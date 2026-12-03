import type { LessonRecord, ResourceRecord } from '../../shared/types'

export interface LessonSource {
  id: string
  listLessons(range: { start: number; end: number }): Promise<LessonRecord[]>
}

export interface ResourceSource {
  id: string
  search(query: string): Promise<ResourceRecord[]>
}

export type SourceRegistry<T> = Map<string, T>

export function createSourceRegistry<T>(sources: T[] = []): SourceRegistry<T> {
  return new Map(sources.map((source) => [(source as { id: string }).id, source]))
}
