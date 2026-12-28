import JSZip from 'jszip';
import { Incident, SafetyZone, TacticalMarker, Team } from '../types/sygma';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildKmlString(
  incident: Incident,
  teams: Team[],
  markers: TacticalMarker[],
  zones: SafetyZone[]
): string {
  const placemarks: string[] = [];

  // Central incident marker
  placemarks.push(`
    <Placemark>
      <name>${escapeXml(`PC - ${incident.number}: ${incident.title}`)}</name>
      <description>${escapeXml(`${incident.category} | ${incident.address} | Comandante: ${incident.commander}`)}</description>
      <Point><coordinates>${incident.lng},${incident.lat},0</coordinates></Point>
    </Placemark>`);

  // Teams
  for (const t of teams) {
    const memberNames = t.members.map((m) => `${m.rank} ${m.fullName}`).join(', ');
    placemarks.push(`
    <Placemark>
      <name>${escapeXml(`Equipe ${t.name} (${t.status})`)}</name>
      <description>${escapeXml(`Chefe: ${t.leaderName} | Missão: ${t.missionType} | Integrantes: ${memberNames || 'N/D'}`)}</description>
      <Point><coordinates>${t.lng},${t.lat},0</coordinates></Point>
    </Placemark>`);
  }

  // Tactical markers
  for (const m of markers) {
    placemarks.push(`
    <Placemark>
      <name>${escapeXml(`[${m.type}] ${m.label}`)}</name>
      <description>${escapeXml(m.notes || '')}</description>
      <Point><coordinates>${m.lng},${m.lat},0</coordinates></Point>
    </Placemark>`);
  }

  // Zone polygons (approximated as 24-vertex circles)
  for (const z of zones) {
    const coords: string[] = [];
    const earthRadius = 6378137;
    for (let i = 0; i <= 24; i++) {
      const angle = (i / 24) * 2 * Math.PI;
      const dLat = (z.radiusMeters * Math.sin(angle)) / earthRadius;
      const dLng =
        (z.radiusMeters * Math.cos(angle)) /
        (earthRadius * Math.cos((z.lat * Math.PI) / 180));
      coords.push(`${z.lng + (dLng * 180) / Math.PI},${z.lat + (dLat * 180) / Math.PI},0`);
    }
    placemarks.push(`
    <Placemark>
      <name>${escapeXml(`Zona ${z.type}: ${z.label}`)}</name>
      <description>${escapeXml(`Raio: ${z.radiusMeters}m`)}</description>
      <Polygon>
        <outerBoundaryIs>
          <LinearRing>
            <coordinates>${coords.join(' ')}</coordinates>
          </LinearRing>
        </outerBoundaryIs>
      </Polygon>
    </Placemark>`);
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>${escapeXml(`SYGMA - ${incident.number} ${incident.title}`)}</name>
    <description>${escapeXml(`Exportado por SYGMA Fire Command & Rescue em ${new Date().toISOString()}`)}</description>
    ${placemarks.join('\n')}
  </Document>
</kml>`;
}

export function downloadKml(incident: Incident, teams: Team[], markers: TacticalMarker[], zones: SafetyZone[]) {
  const kml = buildKmlString(incident, teams, markers, zones);
  const blob = new Blob([kml], { type: 'application/vnd.google-earth.kml+xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SYGMA_${incident.number.replace(/[^a-zA-Z0-9_-]/g, '_')}.kml`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function downloadKmz(
  incident: Incident,
  teams: Team[],
  markers: TacticalMarker[],
  zones: SafetyZone[]
) {
  const kml = buildKmlString(incident, teams, markers, zones);
  const zip = new JSZip();
  zip.file('doc.kml', kml);
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SYGMA_${incident.number.replace(/[^a-zA-Z0-9_-]/g, '_')}.kmz`;
  a.click();
  URL.revokeObjectURL(url);
}

export interface ImportedKmlPoint {
  name: string;
  description: string;
  lat: number;
  lng: number;
}

export async function parseKmlOrKmz(file: File): Promise<ImportedKmlPoint[]> {
  let xmlText = '';
  if (file.name.toLowerCase().endsWith('.kmz')) {
    const zip = await JSZip.loadAsync(file);
    const kmlFile = Object.values(zip.files).find((f) => f.name.toLowerCase().endsWith('.kml'));
    if (!kmlFile) {
      throw new Error('Arquivo KMZ não contém nenhum arquivo .kml interno.');
    }
    xmlText = await kmlFile.async('string');
  } else {
    xmlText = await file.text();
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'text/xml');
  const placemarks = Array.from(doc.getElementsByTagName('Placemark'));
  const points: ImportedKmlPoint[] = [];

  for (const pm of placemarks) {
    const name = pm.getElementsByTagName('name')[0]?.textContent?.trim() || 'Ponto KML';
    const description = pm.getElementsByTagName('description')[0]?.textContent?.trim() || '';
    const coordEl = pm.getElementsByTagName('Point')[0]?.getElementsByTagName('coordinates')[0];
    if (coordEl?.textContent) {
      const parts = coordEl.textContent.trim().split(',').map(Number);
      if (parts.length >= 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
        points.push({ name, description, lng: parts[0], lat: parts[1] });
      }
    }
  }
  return points;
}

export function getGoogleMapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

export function getGoogleMapsDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export function getGoogleEarthUrl(lat: number, lng: number): string {
  return `https://earth.google.com/web/@${lat},${lng},450a,800d,35y,0h,45t,0r`;
}
