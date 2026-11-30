"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

/** Onglets de l'outil « Convertir depuis JPG » : conversions unitaires + GIF animé */
export function ToolModeTabs({
  convert,
  gif,
}: {
  convert: React.ReactNode;
  gif: React.ReactNode;
}) {
  return (
    <Tabs defaultValue="convert">
      <TabsList>
        <TabsTrigger value="convert">Conversions JPG → PNG / GIF</TabsTrigger>
        <TabsTrigger value="gif">Créateur de GIF animé</TabsTrigger>
      </TabsList>
      <TabsContent value="convert" className="mt-4">
        {convert}
      </TabsContent>
      <TabsContent value="gif" className="mt-4">
        {gif}
      </TabsContent>
    </Tabs>
  );
}
