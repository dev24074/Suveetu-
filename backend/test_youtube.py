
import os
from dotenv import load_dotenv
from googleapiclient.discovery import build

load_dotenv()

API_KEY = os.getenv("YOUTUBE_API_KEY")
UPLOADS_PLAYLIST_ID = "UUA vh0mc9wdFQlCTWf9MTZhw".replace(" ", "")

youtube = build("youtube", "v3", developerKey=API_KEY)

response = youtube.playlistItems().list(
    part="snippet,contentDetails",
    playlistId=UPLOADS_PLAYLIST_ID,
    maxResults=10
).execute()

videos = response.get("items", [])

print(f"\nLatest {len(videos)} videos from Suveetu:\n")

for video in videos:
    snippet = video["snippet"]
    video_id = video["contentDetails"]["videoId"]

    print("Title:", snippet["title"])
    print("Video ID:", video_id)
    print("Published:", snippet["publishedAt"])
    print("Thumbnail:", snippet["thumbnails"]["high"]["url"])
    print("YouTube URL:", f"https://www.youtube.com/watch?v={video_id}")
    print("-" * 50)
