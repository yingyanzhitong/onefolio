export interface ExampleCategory {id: string; name: string}
export interface ExampleEntry {id: string; categoryId: string; homeId: string; imageUrl: string; homeName: string; synopsis: string}
export interface ExamplePage {items: ExampleEntry[]; total: number; page: number}
