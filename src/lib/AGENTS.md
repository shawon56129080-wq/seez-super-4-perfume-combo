## src/lib rules
- MP4 uploads pass through `mp4-faststart.ts` in the admin `upload` helper so the index precedes the media; a file with its index at the end forces visitors to download it whole before playback. `deleteVideo` removes the row first, then its files.
