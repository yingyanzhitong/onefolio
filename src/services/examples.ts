import {api} from "./api";
import {imageUrl} from "../domain/image-url";
import type {ExampleCategory, ExamplePage} from "../types/example";
export const getExampleCategories = () => api<ExampleCategory[]>("/v1/public/example-categories", "GET", undefined, false);
export const getExamples = (category = "", page = 1) => api<ExamplePage>(`/v1/public/examples?category=${encodeURIComponent(category)}&page=${page}`, "GET", undefined, false);
export const exampleImage = (url: string, suffix = "?imageView2/1/w/834/h/558/q/85") => imageUrl(url, suffix);
