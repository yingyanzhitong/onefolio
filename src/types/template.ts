import type { TemplateId } from "./home";

export interface TemplateCatalogItem {
  id: TemplateId;
  name: string;
  imageUrl: string;
  memberLevelLimit: number;
  recommendedRatio: string;
}
