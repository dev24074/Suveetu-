import logging
import re

import models
from sqlalchemy import select
from sqlalchemy.orm import Session

from fastapi import APIRouter, Depends, HTTPException
from google.genai.errors import ServerError, ClientError

from database import get_db
from schemas_ai import AIChatRequest, AIChatResponse

from services.ai_service import generate_ai_response
from services.rag_service import (
    retrieve_relevant_chunks,
    format_retrieved_context,
)
from services.video_search_service import (
    search_videos,
    get_latest_videos,
    get_oldest_videos,
)


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/ai",
    tags=["Suveetu AI"],
)


# --------------------------------------------------
# SHARED TEXT MATCHING
# --------------------------------------------------

def matches_any(text: str, patterns: list[str]) -> bool:
    """Return True when any regular expression matches the text."""
    return any(
        re.search(pattern, text, flags=re.IGNORECASE)
        for pattern in patterns
    )


# --------------------------------------------------
# VIDEO DISCOVERY INTENT
# --------------------------------------------------

VIDEO_KEYWORDS = [
    r"\bvideos?\b",
    r"\breels?\b",
    r"\byoutube\b",
    r"\bclips?\b",
    r"\bwatch\b",
]

LATEST_KEYWORDS = [
    r"\blatest\b",
    r"\blast\b",
    r"\bmost recent\b",
    r"\bmost recently\b",
    r"\brecently posted\b",
    r"\brecently uploaded\b",
    r"\bnewest\b",
    r"\bjust posted\b",
    r"\bjust uploaded\b",
]
OLDEST_KEYWORDS = [
    r"\boldest\b",
    r"\bearliest\b",
    r"\bfirst video\b",
    r"\bfirst ever\b",
    r"\boldest uploaded\b",
    r"\boldest posted\b",
]

FOLLOW_UP_PHRASES = [
    "show more",
    "more videos",
    "another one",
    "latest one",
    "those videos",
    "similar videos",
    "more like this",
    "show another",
    "next one",
]

def is_oldest_request(message: str) -> bool:
    return matches_any(message.lower(), OLDEST_KEYWORDS)

def is_video_request(message: str, history: list) -> bool:
    """
    Detect explicit video discovery requests.

    Mentioning Suveetu alone does not trigger video discovery.
    """
    text = message.lower().strip()

    if matches_any(text, VIDEO_KEYWORDS):
        return True

    if any(phrase in text for phrase in FOLLOW_UP_PHRASES):
        recent_history = history[-6:]

        return any(
            item.role in ("assistant", "model")
            and matches_any(
                item.content,
                [
                    r"\bvideos?\b",
                    r"\breels?\b",
                    r"\bclips?\b",
                    r"\byoutube\b",
                ],
            )
            for item in recent_history
        )

    return False


def is_latest_request(message: str) -> bool:
    return matches_any(message.lower(), LATEST_KEYWORDS)




# --------------------------------------------------
# SHORT-FILM AND GENRE RECOMMENDATION
# --------------------------------------------------

GENRE_TERMS = {
    "comedy": ["comedy", "funny", "humour", "humor"],
    "drama": ["drama", "dramatic"],
    "thriller": ["thriller", "suspense"],
    "romance": ["romance", "romantic"],
    "action": ["action"],
}

def detect_genre(message: str) -> str | None:
    """Identify a genre explicitly mentioned by the user."""
    text = message.lower()

    for genre, terms in GENRE_TERMS.items():
        for term in terms:
            if re.search(rf"(?<!\w){re.escape(term)}(?!\w)", text):
                return genre

    return None


def is_short_recommendation_request(message: str) -> bool:
    """Detect requests for short-film or short-video recommendations."""
    patterns = [
        r"\bsuggest\s+me\s+(?:a\s+)?short\b",
        r"\brecommend\s+(?:me\s+)?(?:a\s+)?short\b",
        r"\bsuggest\s+(?:me\s+)?(?:a\s+)?short\s+film\b",
        r"\brecommend\s+(?:me\s+)?(?:a\s+)?short\s+film\b",
        r"\bfind\s+(?:me\s+)?(?:a\s+)?short\s+film\b",
        r"\bshort\s+film\s+recommendations?\b",
        r"\bsuggest\s+something\s+to\s+watch\b",
    ]

    return matches_any(message, patterns)


def is_waiting_for_genre(history: list) -> bool:
    """Check whether the assistant recently asked the user to choose a genre."""
    for item in reversed(history[-6:]):
        if item.role in ("assistant", "model"):
            text = item.content.lower()

            if (
                "genre" in text
                or "what kind of" in text
                or "what type of" in text
            ):
                return True

            # The latest assistant message was not a genre question.
            return False

    return False


def get_previous_genre(history: list) -> str | None:
    """Recover the most recently selected genre from user messages."""
    for item in reversed(history[-12:]):
        if item.role == "user":
            genre = detect_genre(item.content)
            if genre:
                return genre

    return None


def get_previously_shown_urls(history: list) -> set[str]:
    """Extract video URLs already shown in the conversation."""
    urls = set()

    for item in history:
        if item.role in ("assistant", "model"):
            urls.update(
                re.findall(
                    r"https?://(?:www\.)?youtube\.com/watch\?v=[\w-]+",
                    item.content,
                    flags=re.IGNORECASE,
                )
            )

    return urls

# --------------------------------------------------
# GREETING DETECTION
# --------------------------------------------------

GREETING_PATTERNS = [
    r"^(hi|hello|hey|heya)[!.?,\s]*$",
    r"^(good morning|good afternoon|good evening)[!.?,\s]*$",
    r"^(how are you|how are you doing)[!.?,\s]*$",
    r"^(what's up|whats up|howdy)[!.?,\s]*$",
]


def is_greeting_only(message: str) -> bool:
    """Detect messages that contain only a greeting."""
    return matches_any(message.strip(), GREETING_PATTERNS)


# --------------------------------------------------
# SUVEETU KNOWLEDGE INTENT
# --------------------------------------------------


SUVEETU_KEYWORDS = [
    r"\bsuveetu\b",
    r"\bour brand\b",
    r"\bour story\b",
    r"\bour team\b",
    r"\bour creators\b",
    r"\bour website\b",
    r"\bthe cast\b",
    r"\bthe creators\b",
    r"\bthe brand\b",
    r"\bcontent strategy\b",
    r"\bcontent pillars?\b",
    r"\bbrand identity\b",
    r"\blong[- ]term vision\b",
    r"\bmission and vision\b",
    r"\bbrand history\b",
    r"\bwebsite features\b",
    r"\bwhy was .* started\b",
    r"\bhow did .* start\b",
]


CAST_KEYWORDS = [
    r"\bcast\b",
    r"\bcrew\b",
    r"\bactors?\b",
    r"\bdirector\b",
    r"\bproducer\b",
    r"\bcamera\b",
    r"\bcameraman\b",
    r"\bcamera assistant\b",
    r"\bcinematograph(y|er)\b",
    r"\bteam members?\b",
]


def is_suveetu_question(message: str) -> bool:
    return matches_any(message, SUVEETU_KEYWORDS)


def is_cast_question(message: str) -> bool:
    return matches_any(message, CAST_KEYWORDS)


# --------------------------------------------------
# PERSON LOOKUP AND CONVERSATION CONTEXT
# --------------------------------------------------

PERSON_LOOKUP_PATTERNS = [
    r"\bwho is\b",
    r"\bwho's\b",
    r"\btell me about\b",
    r"\bprofile of\b",
    r"\binstagram id of\b",
    r"\binstagram username of\b",
    r"\binstagram of\b",
    r"\bwhat is .*'s role\b",
    r"\bwhat does .* do\b",
]


def is_person_lookup(message: str) -> bool:
    """Detect questions asking about a specific individual."""
    return matches_any(message, PERSON_LOOKUP_PATTERNS)


def has_cast_context(message: str, history: list) -> bool:
    """
    Determine whether this message belongs to a Suveetu cast/crew
    conversation. Only prior USER messages are used as context;
    previous assistant answers are not treated as evidence.
    """
    context_patterns = [
        r"\bsuveetu\b",
        r"\bcast\b",
        r"\bcrew\b",
        r"\bactors?\b",
        r"\bdirector\b",
        r"\bproducer\b",
        r"\bcamera\b",
        r"\bcinematograph(y|er)\b",
        r"\bteam members?\b",
    ]

    if matches_any(message, context_patterns):
        return True

    return any(
        item.role == "user"
        and matches_any(item.content, context_patterns)
        for item in history[-8:]
    )


# --------------------------------------------------
# LIVE CAST AND CREW LOOKUP FROM MYSQL
# --------------------------------------------------

def get_active_cast_members(db: Session) -> list:
    """Fetch active cast and crew records from the existing MySQL table."""
    statement = (
        select(models.CastMember)
        .where(models.CastMember.is_active.is_(True))
        .order_by(models.CastMember.display_order.asc())
    )
    return db.scalars(statement).all()


def find_active_cast_member(db: Session, message: str):
    """
    Match a complete database name in the user's message.
    This avoids asking Gemini to guess whether a person exists.
    """
    members = get_active_cast_members(db)

    for member in members:
        name_pattern = rf"(?<!\w){re.escape(member.name.strip())}(?!\w)"

        if re.search(name_pattern, message, flags=re.IGNORECASE):
            return member

    return None


def get_role_matches(members: list, message: str) -> list:
    """
    Select records based on the role explicitly requested.
    The actual designation always comes from MySQL.
    """
    text = message.lower()

    # A specific assistant role should not return every camera member.
    if "camera assistant" in text or "assistant camera" in text:
        return [
            member for member in members
            if "camera assistant" in member.designation.lower()
            or "assistant camera" in member.designation.lower()
        ]

    if matches_any(text, [r"\bcamera\b", r"\bcameraman\b", r"\bcinematograph(y|er)\b"]):
        return [
            member for member in members
            if "camera" in member.designation.lower()
            or "cinematograph" in member.designation.lower()
        ]

    if matches_any(text, [r"\bdirector\b"]):
        return [
            member for member in members
            if "director" in member.designation.lower()
        ]

    if matches_any(text, [r"\bproducer\b"]):
        return [
            member for member in members
            if "producer" in member.designation.lower()
        ]

    if matches_any(text, [r"\bactors?\b"]):
        return [
            member for member in members
            if "actor" in member.designation.lower()
        ]

    # Generic cast/crew/team request: return all active records.
    return members


def format_member_record(member) -> str:
    """Format one verified MySQL record for a direct response."""
    instagram = member.instagram_url or "Not available"

    return (
        f"{member.name} — {member.designation}\n"
        f"Instagram: {instagram}"
    )


def build_cast_role_reply(db: Session, message: str) -> str:
    """
    Answer role/team questions directly from MySQL.
    Gemini is not used to invent or expand the member list.
    """
    members = get_active_cast_members(db)

    if not members:
        return "There are currently no active cast or crew records in our database."

    matched_members = get_role_matches(members, message)

    if not matched_members:
        return (
            "I couldn't find any active Suveetu members with that "
            "designation in the verified team database."
        )

    lines = [
        format_member_record(member)
        for member in matched_members
    ]

    return "According to the current Suveetu team records:\n\n" + "\n".join(lines)


# --------------------------------------------------
# CHAT ENDPOINT
# --------------------------------------------------

@router.post("/chat", response_model=AIChatResponse)
def chat(
    payload: AIChatRequest,
    db: Session = Depends(get_db),
):
    message = payload.message.strip()

    if not message:
        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty.",
        )

    try:
        # ---------------------------------------
        # 1. VIDEO DISCOVERY
        # ---------------------------------------

        
        # ---------------------------------------
        # 1. INTELLIGENT VIDEO DISCOVERY
        # ---------------------------------------

        genre = detect_genre(message)
        genre_followup = (
            genre is not None
            and is_waiting_for_genre(payload.history)
        )

        short_request = is_short_recommendation_request(message)

        previous_genre = get_previous_genre(payload.history)

        recommendation_followup = (
            any(
                phrase in message.lower()
                for phrase in FOLLOW_UP_PHRASES
            )
            and previous_genre is not None
        )

        recommendation_request = (
            short_request
            or genre_followup
            or recommendation_followup
        )

        if recommendation_request:

            # Ask for a genre when the user hasn't selected one.
            if short_request and genre is None:
                return AIChatResponse(
                    reply=(
                        "Sure! What genre would you prefer? "
                        "Comedy, drama, thriller, romance or action?"
                    ),
                    videos=[],
                    intent="video_discovery",
                )

            selected_genre = (
                genre
                or previous_genre
            )

            if selected_genre:
                candidates = search_videos(
                    db,
                    selected_genre,
                    limit=25,
                )
            else:
                candidates = []

            previously_shown = get_previously_shown_urls(
                payload.history
            )

            videos = [
                video for video in candidates
                if video.video_url not in previously_shown
            ][:5]

            if not videos:
                return AIChatResponse(
                    reply=(
                        f"I couldn't find any verified "
                        f"{selected_genre or 'matching'} videos "
                        "in the Suveetu catalogue right now. "
                        "Try another genre."
                    ),
                    videos=[],
                    intent="video_discovery",
                )

            video_results = [
                {
                    "id": video.id,
                    "title": video.title,
                    "description": video.description,
                    "thumbnail_url": video.thumbnail_url,
                    "video_url": video.video_url,
                    "published_at": (
                        video.published_at.isoformat()
                        if video.published_at
                        else None
                    ),
                }
                for video in videos
            ]

            return AIChatResponse(
                reply=(
                    f"Here are some Suveetu videos "
                    f"matching your {selected_genre} preference!"
                ),
                videos=video_results,
                intent="video_discovery",
            )

        # Preserve existing explicit video searches.
        if is_video_request(message, payload.history):

            if is_oldest_request(message):
                videos = get_oldest_videos(db, limit=1)

            elif is_latest_request(message):
                videos = get_latest_videos(db, limit=1)

            else:
                videos = search_videos(db, message)

            if not videos:
                return AIChatResponse(
                    reply=(
                        "I couldn't find matching videos "
                        "in the Suveetu catalogue."
                    ),
                    videos=[],
                    intent="video_discovery",
                )

            video_results = [
                {
                    "id": video.id,
                    "title": video.title,
                    "description": video.description,
                    "thumbnail_url": video.thumbnail_url,
                    "video_url": video.video_url,
                    "published_at": (
                        video.published_at.isoformat()
                        if video.published_at
                        else None
                    ),
                }
                for video in videos
            ]

            if is_oldest_request(message):
                reply = "Here is the oldest video posted by Suveetu!"
            elif is_latest_request(message):
                reply = "Here is the latest video posted by Suveetu!"
            else:
                reply = "Here are some videos from Suveetu!"

            return AIChatResponse(
                reply=reply,
                videos=video_results,
                intent="video_discovery",
            )

        # ---------------------------------------
        # 2. DIRECT PERSON LOOKUP FROM MYSQL
        # ---------------------------------------

        if (
            is_person_lookup(message)
            and has_cast_context(message, payload.history)
            and not is_cast_question(message)
        ):
            member = find_active_cast_member(db, message)

            if member is None:
                return AIChatResponse(
                    reply=(
                        "I couldn't find a verified active Suveetu "
                        "cast or crew member matching that name "
                        "in our database."
                    ),
                    videos=[],
                    intent="general",
                )

            return AIChatResponse(
                reply=format_member_record(member),
                videos=[],
                intent="general",
            )

        # ---------------------------------------
        # 3. ROLE / CAST / CREW QUESTIONS FROM MYSQL
        # ---------------------------------------

        if is_cast_question(message):
            reply = build_cast_role_reply(db, message)

            return AIChatResponse(
                reply=reply,
                videos=[],
                intent="general",
            )

        # ---------------------------------------
        # 4. SUVEETU BRAND KNOWLEDGE FROM CHROMADB
        # ---------------------------------------

        retrieved_context = ""

        if not is_greeting_only(message) and is_suveetu_question(message):
            retrieved_chunks = retrieve_relevant_chunks(
                question=message,
                top_k=4,
            )

            retrieved_context = format_retrieved_context(
                retrieved_chunks
            )

            if not retrieved_chunks:
                retrieved_context = (
                    "NO VERIFIED SUVEETU INFORMATION WAS FOUND "
                    "FOR THIS QUESTION. Do not guess or invent "
                    "an answer. Explain that verified information "
                    "is currently unavailable."
                )

            logger.info(
                "Suveetu RAG retrieved %d knowledge chunks",
                len(retrieved_chunks),
            )

        # ---------------------------------------
        # 5. GEMINI RESPONSE GENERATION
        # ---------------------------------------

        reply = generate_ai_response(
            message=message,
            history=payload.history,
            retrieved_context=retrieved_context,
        )

        return AIChatResponse(
            reply=reply,
            videos=[],
            intent="general",
        )

    # ---------------------------------------
    # 6. GEMINI SERVER ERRORS
    # ---------------------------------------

    except ServerError as error:
        logger.exception("Gemini server is temporarily unavailable")

        raise HTTPException(
            status_code=503,
            detail=(
                "Gemini AI is temporarily busy. "
                "Please try again in a moment."
            ),
        ) from error

    # ---------------------------------------
    # 7. GEMINI CLIENT ERRORS
    # ---------------------------------------

    except ClientError as error:
        logger.exception("Gemini API request failed")

        raise HTTPException(
            status_code=502,
            detail=(
                "Gemini API request failed. "
                "Please check your model and API configuration."
            ),
        ) from error

    # ---------------------------------------
    # 8. CONFIGURATION ERRORS
    # ---------------------------------------

    except RuntimeError as error:
        logger.exception("Suveetu AI configuration error")

        raise HTTPException(
            status_code=503,
            detail="Suveetu AI is not configured or available.",
        ) from error

    # ---------------------------------------
    # 9. UNEXPECTED ERRORS
    # ---------------------------------------

    except Exception as error:
        logger.exception("Unexpected Suveetu AI error")

        raise HTTPException(
            status_code=500,
            detail="An unexpected error occurred in Suveetu AI.",
        ) from error
