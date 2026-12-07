from typing import Literal
from pydantic import BaseModel, Field
#defines the data format between the react and fastapi


class ChatMessage(BaseModel):
    role: Literal["user", "assistant", "model"]
    content: str = Field(min_length=1, max_length=5000)


class AIChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    conversation_id: str | None = None
    history: list[ChatMessage] = Field(default_factory=list)


class RecommendedVideo(BaseModel):
    id: int
    title: str
    description: str | None = None
    thumbnail_url: str | None = None
    video_url: str
    published_at: str | None = None


class AIChatResponse(BaseModel):
    reply: str
    videos: list[RecommendedVideo] = Field(default_factory=list)
    intent: str
