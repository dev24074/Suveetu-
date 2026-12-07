import re

from sqlalchemy import select, or_

import models
#This service searches your existing youtube_videos table. It doesn't create or modify any tables.

STOP_WORDS = {
    "show", "me", "the", "latest", "recent", "newest",
    "video", "videos", "short", "shorts", "suveetu",
    "find", "search", "recommend", "some", "please",
    "about", "related", "to", "for", "a", "an", "in",
    "on", "of", "i", "want", "watch", "give", "best"
}


def search_videos(db, query: str, limit: int = 5):

    words = re.findall(r"[a-zA-Z0-9]+", query.lower())

    keywords = [
        word for word in words
        if word not in STOP_WORDS and len(word) > 1
    ]

    statement = select(models.YouTubeVideo)

    # Search titles and descriptions.
    if keywords:

        conditions = []

        for word in keywords:
            conditions.append(
                models.YouTubeVideo.title.ilike(f"%{word}%")
            )

            conditions.append(
                models.YouTubeVideo.description.ilike(f"%{word}%")
            )

        statement = statement.where(or_(*conditions))

    videos = db.scalars(statement).all()

    # Rank by title matches, description matches and recency.
    def relevance(video):

        title = (video.title or "").lower()
        description = (video.description or "").lower()

        score = 0

        for word in keywords:
            if word in title:
                score += 3

            if word in description:
                score += 1

        published = video.published_at

        timestamp = (
            published.timestamp()
            if published else 0
        )

        return score, timestamp

    videos.sort(key=relevance, reverse=True)

    return videos[:limit]


def get_latest_videos(db, limit: int = 5):

    statement = (
        select(models.YouTubeVideo)
        .order_by(
            models.YouTubeVideo.published_at.desc(),
            models.YouTubeVideo.id.desc()
        )
        .limit(limit)
    )

    return db.scalars(statement).all()

def get_oldest_videos(db, limit: int = 1):
    statement = (
        select(models.YouTubeVideo)
        .where(models.YouTubeVideo.published_at.is_not(None))
        .order_by(
            models.YouTubeVideo.published_at.asc(),
            models.YouTubeVideo.id.asc()
        )
        .limit(limit)
    )

    return db.scalars(statement).all()