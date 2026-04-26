import uuid
from datetime import date, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.engineered_features import EngineeredFeatures
from app.models.daily_entry import DailyEntry
from app.models.insight import Insight
from app.models.ml_model_metadata import MLModelMetadata
from app.schemas.analytics import (
    DashboardResponse, LifeScoreComponents, InsightResponse,
    LifeScoreHistoryPoint, PredictionResponse, ClusterBreakdownResponse,
    AnomalyResponse, CorrelationResponse
)
from app.cache.redis_client import get_cached, set_cached, invalidate_user_cache
from app.utils.security import get_current_user

router = APIRouter()


@router.get("/dashboard", response_model=DashboardResponse)
async def get_dashboard(
    user_id: str = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get the main dashboard data.
    Checks Redis cache first (TTL: 1 hour).
    """
    cache_key = f"dashboard:{user_id}"
    cached = get_cached(cache_key)
    if cached:
        return DashboardResponse(**cached)

    uid = uuid.UUID(user_id)
    today = date.today()

    # Count total days tracked
    count_stmt = select(func.count()).where(DailyEntry.user_id == uid)
    count_result = await db.execute(count_stmt)
    days_tracked = count_result.scalar() or 0

    # Get today's features
    feat_stmt = select(EngineeredFeatures).where(
        and_(EngineeredFeatures.user_id == uid, EngineeredFeatures.date == today)
    )
    feat_result = await db.execute(feat_stmt)
    today_features = feat_result.scalar_one_or_none()

    # Get yesterday's features for comparison
    yesterday = today - timedelta(days=1)
    yest_stmt = select(EngineeredFeatures).where(
        and_(EngineeredFeatures.user_id == uid, EngineeredFeatures.date == yesterday)
    )
    yest_result = await db.execute(yest_stmt)
    yest_features = yest_result.scalar_one_or_none()

    # Compute life score change
    life_score = today_features.life_score if today_features and today_features.life_score else 0
    yest_score = yest_features.life_score if yest_features and yest_features.life_score else life_score
    score_change = round(life_score - yest_score, 1)

    # Get top 3 insights for today — CRITICAL first
    # FIX: use explicit CASE ordering, not .desc() on enum (lexicographic, not severity order)
    from sqlalchemy import case
    severity_order = case(
        {"CRITICAL": 0, "WARNING": 1, "INFO": 2},
        value=Insight.severity,
    )
    insight_stmt = (
        select(Insight)
        .where(and_(Insight.user_id == uid, Insight.date == today))
        .order_by(severity_order.asc())
        .limit(3)
    )
    insight_result = await db.execute(insight_stmt)
    top_insights = [
        {
            "id": str(i.id),
            "title": i.title,
            "message": i.message,
            "severity": i.severity.value if hasattr(i.severity, 'value') else i.severity,
            "insight_type": i.insight_type.value if hasattr(i.insight_type, 'value') else i.insight_type,
        }
        for i in insight_result.scalars().all()
    ]

    # Get 30-day trend data
    trend_start = today - timedelta(days=30)
    trend_stmt = (
        select(EngineeredFeatures)
        .where(and_(
            EngineeredFeatures.user_id == uid,
            EngineeredFeatures.date >= trend_start,
        ))
        .order_by(EngineeredFeatures.date.asc())
    )
    trend_result = await db.execute(trend_stmt)
    trend_data = [
        {
            "date": str(f.date),
            "life_score": f.life_score or 0,
            "sleep_score": f.sleep_score or 0,
            "productivity_score": f.productivity_score or 0,
        }
        for f in trend_result.scalars().all()
    ]

    components = LifeScoreComponents(
        sleep=today_features.life_score_sleep if today_features and today_features.life_score_sleep else 0,
        productivity=today_features.life_score_productivity if today_features and today_features.life_score_productivity else 0,
        health=today_features.life_score_health if today_features and today_features.life_score_health else 0,
        finance=today_features.life_score_finance if today_features and today_features.life_score_finance else 0,
        mood_adjustment=0,
    )

    response = DashboardResponse(
        today_date=str(today),
        life_score=life_score,
        life_score_components=components,
        life_score_change_from_yesterday=score_change,
        cluster_label=today_features.cluster_name if today_features else None,
        top_insights=top_insights,
        trend_data=trend_data,
        days_tracked=days_tracked,
        is_data_sufficient_for_ml=days_tracked >= 14,
    )

    # Cache for 1 hour
    set_cached(cache_key, response.model_dump(), ttl=3600)
    return response


@router.get("/life-score/history", response_model=list[LifeScoreHistoryPoint])
async def get_life_score_history(
    days: int = Query(30, ge=7, le=365),
    user_id: str = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get life score history for the last N days."""
    cache_key = f"life_score_history:{user_id}:{days}"
    cached = get_cached(cache_key)
    if cached:
        return cached

    uid = uuid.UUID(user_id)
    start = date.today() - timedelta(days=days)

    stmt = (
        select(EngineeredFeatures)
        .where(and_(
            EngineeredFeatures.user_id == uid,
            EngineeredFeatures.date >= start,
        ))
        .order_by(EngineeredFeatures.date.asc())
    )
    result = await db.execute(stmt)
    features = result.scalars().all()

    history = [
        LifeScoreHistoryPoint(
            date=str(f.date),
            life_score=f.life_score or 0,
            sleep_score=f.sleep_score,
            productivity_score=f.productivity_score,
            health_score=f.life_score_health,
            finance_score=f.life_score_finance,
            cluster_name=f.cluster_name,
            is_anomaly=f.is_anomaly or False,
        )
        for f in features
    ]

    set_cached(cache_key, [h.model_dump() for h in history], ttl=3600)
    return history


@router.get("/insights", response_model=list[InsightResponse])
async def get_insights(
    entry_date: Optional[date] = Query(None, alias="date"),
    severity: Optional[str] = Query(None),
    user_id: str = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get insights, optionally filtered by date and/or severity."""
    uid = uuid.UUID(user_id)
    stmt = select(Insight).where(Insight.user_id == uid)

    if entry_date:
        stmt = stmt.where(Insight.date == entry_date)
    if severity:
        stmt = stmt.where(Insight.severity == severity)

    stmt = stmt.order_by(Insight.severity.desc(), Insight.created_at.desc()).limit(50)
    result = await db.execute(stmt)
    insights = result.scalars().all()

    return [
        InsightResponse(
            id=str(i.id),
            date=str(i.date),
            insight_type=i.insight_type.value if hasattr(i.insight_type, 'value') else i.insight_type,
            severity=i.severity.value if hasattr(i.severity, 'value') else i.severity,
            title=i.title,
            message=i.message,
            data_payload=i.data_payload,
            is_read=i.is_read,
            created_at=i.created_at.isoformat() if i.created_at else "",
        )
        for i in insights
    ]


@router.get("/prediction/tomorrow", response_model=Optional[PredictionResponse])
async def get_prediction(
    user_id: str = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get tomorrow's productivity prediction."""
    cache_key = f"prediction:{user_id}"
    cached = get_cached(cache_key)
    if cached:
        return PredictionResponse(**cached)

    # Prediction data comes from the ML pipeline - return None if not yet computed
    uid = uuid.UUID(user_id)
    today = date.today()

    stmt = select(EngineeredFeatures).where(
        and_(EngineeredFeatures.user_id == uid, EngineeredFeatures.date == today)
    )
    result = await db.execute(stmt)
    features = result.scalar_one_or_none()

    if not features or features.predicted_productivity is None:
        return None

    # FIX: read real RF metadata for key_driver and importances
    key_driver      = "sleep_score_lag1"
    key_driver_pct  = 0.0
    improvement_tip = "Get 7+ hours of quality sleep tonight to boost tomorrow's productivity."

    meta_stmt = (
        select(MLModelMetadata)
        .where(and_(
            MLModelMetadata.user_id == uid,
            MLModelMetadata.model_type == 'rf_regressor',
            MLModelMetadata.is_active == True,
        ))
        .order_by(MLModelMetadata.trained_at.desc())
        .limit(1)
    )
    meta_result = await db.execute(meta_stmt)
    rf_meta = meta_result.scalar_one_or_none()
    if rf_meta and rf_meta.metrics:
        importances = rf_meta.metrics.get('feature_importances', {})
        if importances:
            key_driver     = max(importances, key=importances.get)
            key_driver_pct = float(importances[key_driver])

    tips = {
        'sleep_score_lag1':    "Get 7–9 hours of quality sleep tonight.",
        'screen_time_lag1':    "Keep screen time under 3 hours today.",
        'activity_index_lag1': "Hit 10,000 steps to improve tomorrow's output.",
        'mood_score_lag1':     "Your mood is the key driver — rest and recharge.",
        'sleep_7d_avg':        "Maintain consistent sleep over the next few days.",
        'distraction_7d_avg':  "Reduce distractions to improve weekly output.",
        'sleep_7d_std':        "Irregular sleep is hurting you — aim for a consistent bedtime.",
    }
    improvement_tip = tips.get(key_driver, improvement_tip)

    response = PredictionResponse(
        predicted_productivity=features.predicted_productivity,
        confidence_interval={
            "lower": features.pred_confidence_lower or 0,
            "upper": features.pred_confidence_upper or 100,
        },
        key_driver=key_driver,
        key_driver_importance_pct=key_driver_pct,
        improvement_tip=improvement_tip,
    )

    set_cached(cache_key, response.model_dump(), ttl=21600)
    return response


@router.get("/clusters", response_model=Optional[ClusterBreakdownResponse])
async def get_clusters(
    user_id: str = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get cluster breakdown for the user's data."""
    cache_key = f"clusters:{user_id}"
    cached = get_cached(cache_key)
    if cached:
        return ClusterBreakdownResponse(**cached)

    uid = uuid.UUID(user_id)

    stmt = (
        select(EngineeredFeatures)
        .where(and_(
            EngineeredFeatures.user_id == uid,
            EngineeredFeatures.cluster_label.isnot(None),
        ))
    )
    result = await db.execute(stmt)
    features = result.scalars().all()

    if not features:
        return None

    # Aggregate cluster data
    cluster_counts: dict = {}
    cluster_features: dict = {}
    total = len(features)

    for f in features:
        name = f.cluster_name or f"Cluster {f.cluster_label}"
        if name not in cluster_counts:
            cluster_counts[name] = 0
            cluster_features[name] = {
                "sleep_score": [], "distraction_level": [],
                "activity_index": [], "productivity_score": [], "spend_ratio": []
            }
        cluster_counts[name] += 1
        for key in cluster_features[name]:
            val = getattr(f, key, None)
            if val is not None:
                cluster_features[name][key].append(val)

    clusters = []
    radar_data = []
    for name, count in cluster_counts.items():
        avg_feats = {k: round(sum(v) / len(v), 2) if v else 0 for k, v in cluster_features[name].items()}
        clusters.append({
            "cluster_name": name,
            "day_count": count,
            "pct_of_total": round(count / total * 100, 1),
            "avg_features": avg_feats,
        })
        radar_data.append({"cluster": name, **avg_feats})

    response = ClusterBreakdownResponse(clusters=clusters, radar_data=radar_data)
    set_cached(cache_key, response.model_dump(), ttl=43200)
    return response


@router.get("/anomalies", response_model=list[AnomalyResponse])
async def get_anomalies(
    last_n_days: int = Query(7, ge=1, le=90),
    user_id: str = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get anomalous days in the last N days."""
    uid = uuid.UUID(user_id)
    start = date.today() - timedelta(days=last_n_days)

    stmt = (
        select(EngineeredFeatures)
        .where(and_(
            EngineeredFeatures.user_id == uid,
            EngineeredFeatures.date >= start,
            EngineeredFeatures.is_anomaly == True,
        ))
        .order_by(EngineeredFeatures.date.desc())
    )
    result = await db.execute(stmt)
    anomalies = result.scalars().all()

    return [
        AnomalyResponse(
            date=str(a.date),
            anomaly_score=a.anomaly_score or 0,
            # FIX: pull feature_deviations and primary_feature from daily insight records
            primary_anomaly_feature=_get_anomaly_primary_feature(a),
            feature_deviations=_get_anomaly_deviations(a),
            insight_message=(
                f"Unusual day on {a.date}: anomaly score {a.anomaly_score or 0:.2f}. "
                f"Your behaviour deviated significantly from your baseline."
            ),
        )
        for a in anomalies
    ]


@router.get("/correlations", response_model=list[CorrelationResponse])
async def get_correlations(
    user_id: str = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get significant correlations in user's data (requires 30+ days)."""
    cache_key = f"correlations:{user_id}"
    cached = get_cached(cache_key)
    if cached:
        return cached

    uid = uuid.UUID(user_id)
    from sqlalchemy import select as sa_select
    from app.models.daily_entry import DailyEntry as DE
    from app.ml.correlation import analyse_correlations
    import pandas as pd

    stmt = sa_select(DE).where(DE.user_id == uid).order_by(DE.date.asc())
    result = await db.execute(stmt)
    entries = result.scalars().all()

    if len(entries) < 30:
        return []

    records = [
        {
            'sleep_hours':       float(e.sleep_hours),
            'screen_time_hours': float(e.screen_time_hours),
            'steps':             e.steps,
            'deep_work_hours':   float(e.deep_work_hours),
            'daily_spend':       float(e.daily_spend),
            'mood_score':        e.mood_score,
            # FIX: do NOT include productivity_score — it would be all-None and crash pearsonr
            # Correlation analysis only uses raw entry columns it can see
        }
        for e in entries
    ]
    df = pd.DataFrame(records)
    # Drop any column that is entirely null before running correlation
    df = df.dropna(axis=1, how='all')

    findings = analyse_correlations(df)
    response = [
        CorrelationResponse(
            feature_a=f['feature_a'], feature_b=f['feature_b'],
            name_a=f['name_a'], name_b=f['name_b'],
            r=f['r'], p_value=f['p_value'],
            insight_message=f['insight_message'],
        )
        for f in findings
    ]

    set_cached(cache_key, [r.model_dump() for r in response], ttl=43200)
    return response


def _get_anomaly_primary_feature(feat_obj) -> str | None:
    """Read primary anomaly feature stored during ML pipeline run."""
    return getattr(feat_obj, 'primary_anomaly_feature', None)


def _get_anomaly_deviations(feat_obj) -> dict:
    """Read feature deviations stored during ML pipeline run."""
    return getattr(feat_obj, 'anomaly_details', None) or {}
