import redis
import json
import logging
from typing import Any
from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

try:
    redis_client = redis.Redis.from_url(
        settings.REDIS_URL,
        decode_responses=True,
        socket_connect_timeout=5,
    )
    redis_client.ping()
    REDIS_AVAILABLE = True
except (redis.ConnectionError, redis.exceptions.ConnectionError):
    logger.warning("Redis not available — caching disabled.")
    redis_client = None
    REDIS_AVAILABLE = False


def get_cached(key: str) -> Any | None:
    """Get a value from Redis cache. Returns None if cache miss or Redis unavailable."""
    if not REDIS_AVAILABLE or not redis_client:
        return None
    try:
        val = redis_client.get(key)
        return json.loads(val) if val else None
    except Exception:
        return None


def set_cached(key: str, value: Any, ttl: int = 3600) -> None:
    """Set a value in Redis cache with TTL (seconds)."""
    if not REDIS_AVAILABLE or not redis_client:
        return
    try:
        redis_client.setex(key, ttl, json.dumps(value, default=str))
    except Exception:
        pass


def invalidate_user_cache(user_id: str) -> None:
    """Delete all cache keys for a specific user."""
    if not REDIS_AVAILABLE or not redis_client:
        return
    try:
        pattern = f"*:{user_id}*"
        keys = redis_client.keys(pattern)
        if keys:
            redis_client.delete(*keys)
    except Exception:
        pass
