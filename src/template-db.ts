import type { WorkoutTemplate } from './types'

const DATABASE_NAME = 'trainings-app-workout-templates-db'
const STORE_NAME = 'templates'
const DATABASE_VERSION = 1

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME, { keyPath: 'id' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function transaction<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = database.transaction(STORE_NAME, mode)
    const request = work(tx.objectStore(STORE_NAME))
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    tx.oncomplete = () => database.close()
    tx.onerror = () => reject(tx.error)
  })
}

export const saveWorkoutTemplate = (template: WorkoutTemplate) => transaction('readwrite', (store) => store.put(template))

export const deleteWorkoutTemplate = (id: string) => transaction('readwrite', (store) => store.delete(id))

export async function getWorkoutTemplates(): Promise<WorkoutTemplate[]> {
  const templates = await transaction<WorkoutTemplate[]>('readonly', (store) => store.getAll())
  return templates.filter((template) => template && typeof template.id === 'string' && Array.isArray(template.steps))
}
