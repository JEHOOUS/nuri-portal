/**
 * 저장소 경로용 파일 이름. Supabase Storage 는 한글 등 ASCII 밖 문자가 든 경로를 거부(400)하므로
 * 영문·숫자만 남기고 확장자를 유지합니다. 원래 파일 이름은 submit_document 의 fname 으로 따로 저장됩니다.
 */
export function storageName(original: string, now = Date.now()): string {
  const dot = original.lastIndexOf('.');
  const ext = dot > 0 ? original.slice(dot + 1).replace(/[^A-Za-z0-9]/g, '').slice(0, 10).toLowerCase() : '';
  const base = (dot > 0 ? original.slice(0, dot) : original)
    .replace(/[^A-Za-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
  return `${now}_${base || 'file'}${ext ? '.' + ext : ''}`;
}
