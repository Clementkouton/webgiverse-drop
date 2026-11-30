import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { getTool, IMAGE_TOOLS, TOOL_CATEGORIES } from "@/lib/tools";
import { TablerIcon } from "@/components/ui/icons";
import { ClientImageTool } from "@/components/tools/client-image-tool";
import { PhotoEditor } from "@/components/tools/photo-editor";
import { MemeGenerator } from "@/components/tools/meme-generator";
import { HtmlToImage } from "@/components/tools/html-to-image";
import { GifCreator } from "@/components/tools/gif-creator";
import { ToolModeTabs } from "@/components/tools/tool-mode-tabs";

export function generateStaticParams() {
  return IMAGE_TOOLS.map((tool) => ({ tool: tool.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tool: string }>;
}): Promise<Metadata> {
  const { tool: slug } = await params;
  const tool = getTool(slug);
  return {
    title: tool ? tool.name : "Outil",
    description: tool?.shortDesc,
  };
}

export default async function ImageToolPage({
  params,
}: {
  params: Promise<{ tool: string }>;
}) {
  const { tool: slug } = await params;
  const tool = getTool(slug);
  if (!tool) notFound();

  const session = await getSession();
  const plan = session?.plan ?? "FREE";
  const category = TOOL_CATEGORIES.find((c) => c.id === tool.category);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* En-tête */}
      <div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Link href="/dashboard" className="hover:text-foreground">
            Vue d&apos;ensemble
          </Link>
          <span>/</span>
          <span>{category?.label}</span>
        </div>
        <div className="mt-3 flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] dark:bg-[#16203A]">
            <TablerIcon name={tool.icon} size={24} className="text-[#1D4ED8]" />
          </span>
          <div>
            <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold tracking-tight">
              {tool.name}
              {tool.batch && (
                <span className="rounded-full border border-[#DDD6FE] bg-[#F5F3FF] dark:bg-[#2A1B4D] px-2.5 py-0.5 text-[10px] font-semibold text-[#6D28D9] dark:text-[#C4B5FD]">
                  TRAITEMENT PAR LOT
                </span>
              )}
            </h1>
            <p className="mt-1 max-w-2xl text-muted-foreground">{tool.shortDesc}</p>
          </div>
        </div>
      </div>

      {/* Contenu de l'outil */}
      {tool.slug === "edit-photo" ? (
        <PhotoEditor />
      ) : tool.slug === "meme-generator" ? (
        <MemeGenerator />
      ) : tool.slug === "html-to-image" ? (
        <HtmlToImage />
      ) : tool.slug === "convert-from-jpg" ? (
        <ToolModeTabs
          convert={
            <ClientImageTool
              tool={tool}
              plan={plan}
            />
          }
          gif={<GifCreator />}
        />
      ) : (
        <ClientImageTool tool={tool} plan={plan} />
      )}

      {/* Suggestions d'outils liés */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-net">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Autres outils {category?.label.toLowerCase()}
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {IMAGE_TOOLS.filter((t) => t.category === tool.category && t.slug !== tool.slug).map((t) => (
            <Link
              key={t.slug}
              href={`/dashboard/images/${t.slug}`}
              className="flex items-center gap-3 rounded-xl border border-border bg-background p-3 hover:border-[#1D4ED8] transition-colors"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] dark:bg-[#16203A]">
                <TablerIcon name={t.icon} size={17} className="text-[#1D4ED8]" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{t.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{t.shortDesc}</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
