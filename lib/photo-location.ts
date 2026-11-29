// Where a photo was taken: the GPS position phones save in the picture (EXIF),
// turned into a country and place name by BigDataCloud's free reverse
// geocoding (only the coordinates are sent, never the photo).
// null = no position in the photo (e.g. sent through WhatsApp) or no answer.
export type PhotoLocation = { country: string; place: string };

export async function photoLocation(file: File): Promise<PhotoLocation | null> {
  try {
    const { gps } = await import("exifr");
    const position = await gps(file);
    if (!position || !Number.isFinite(position.latitude) || !Number.isFinite(position.longitude)) {
      return null;
    }
    const response = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${position.latitude.toFixed(5)}&longitude=${position.longitude.toFixed(5)}&localityLanguage=en`,
      { signal: AbortSignal.timeout(8000) },
    );
    if (!response.ok) {
      return null;
    }
    const body = (await response.json()) as { countryName?: string; city?: string; locality?: string; principalSubdivision?: string };
    const country = body.countryName?.replace(/ \(the\)$/, "").trim();
    const place = (body.locality || body.city || body.principalSubdivision || "").trim();
    return country ? { country, place } : null;
  } catch {
    return null;
  }
}
