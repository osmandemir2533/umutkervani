import { kayitPath } from './kayitPath'

/** @deprecated Kullanım: kayitPath — /vaka kaldırıldı */
export function vakaPath(kayitNo: string | null | undefined): string {
  return kayitPath(kayitNo)
}
