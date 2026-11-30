import { Suspense } from "react";
import { VideoDownloader } from "@/components/video/video-downloader";
import { Skeleton } from "@/components/ui/skeleton";

export default function VideoPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl space-y-6">
          <Skeleton className="h-10 w-80" />
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      }
    >
      <VideoDownloader />
    </Suspense>
  );
}
