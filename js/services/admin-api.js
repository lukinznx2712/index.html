export async function adminRequest(path, data) {
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Não foi possível salvar. Tente novamente.');
  return result;
}
const uploaded = new Map();
export async function publishImage(image) {
  if (!image.startsWith('data:')) return image;
  if (!uploaded.has(image)) uploaded.set(image, adminRequest('/api/admin/images', { image }).then(result => result.image).catch(error => { uploaded.delete(image); throw error; }));
  return uploaded.get(image);
}
