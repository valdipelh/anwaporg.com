import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface Movie {
 id: string;
 url: string;
 ruTitle: string;
 originTitle: string;
 kpId: string;
 kpRating: string;
 imdbId: string;
 imdbRating: string;
 tmdbId: string;
 poster: string;
 backdrop: string;
 overview: string;
 year: string;
 slug: string;
 type: 'movie';
}

export interface Serial {
 id: string;
 url: string;
 name: string;
 ename: string;
 kpId: string;
 kpRating: string;
 imdbId: string;
 imdbRating: string;
 tmdbId: string;
 poster: string;
 backdrop: string;
 about: string;
 year: string;
 slug: string;
 type: 'serial';
}

export type ContentItem = Movie | Serial;

/**
 * Parse CSV content handling multiline quoted fields correctly.
 * Returns array of parsed rows (each row is an array of field values).
 */
function parseCsv(content: string): string[][] {
 const rows: string[][] = [];
 let currentRow: string[] = [];
 let currentField = '';
 let inQuotes = false;
 let i = 0;

 while (i < content.length) {
 const char = content[i];

 if (inQuotes) {
 if (char === '"') {
 // Check for escaped quote ""
 if (i + 1 < content.length && content[i + 1] === '"') {
 currentField += '"';
 i += 2;
 } else {
 // End of quoted field
 inQuotes = false;
 i++;
 }
 } else {
 currentField += char;
 i++;
 }
 } else {
 if (char === '"') {
 inQuotes = true;
 i++;
 } else if (char === ',') {
 currentRow.push(currentField.trim());
 currentField = '';
 i++;
 } else if (char === '\n' || char === '\r') {
 // Handle \r\n
 if (char === '\r' && i + 1 < content.length && content[i + 1] === '\n') {
 i++;
 }
 currentRow.push(currentField.trim());
 currentField = '';
 if (currentRow.some((f) => f !== '')) {
 rows.push(currentRow);
 }
 currentRow = [];
 i++;
 } else {
 currentField += char;
 i++;
 }
 }
 }

 // Don't forget the last field/row
 if (currentField !== '' || currentRow.length > 0) {
 currentRow.push(currentField.trim());
 if (currentRow.some((f) => f !== '')) {
 rows.push(currentRow);
 }
 }

 return rows;
}

function extractYear(url: string): string {
 const match = url.match(/(\d{4})/);
 return match ? match[1] : '';
}

function extractSlug(url: string, fallbackName?: string): string {
 const parts = url.split('/').filter(Boolean);
 // For serials like /show/dexter/, take the last segment (dexter)
 // For movies like /movie/interstellar-2014/, take the second-to-last or last meaningful segment
 if (parts.length >= 2) {
 const last = parts[parts.length - 1];
 const secondLast = parts[parts.length - 2];
 // If last segment looks like a name (not just "movie" or "show"), use it
 if (last && last !== 'movie' && last !== 'show') {
 return last;
 }
 if (secondLast && secondLast !== 'movie' && secondLast !== 'show') {
 return secondLast;
 }
 }
 // Fallback to name-based slug for serials
 if (fallbackName) {
 return fallbackName
 .toLowerCase()
 .replace(/[^a-zа-яё0-9\s-]/gi, '')
 .replace(/\s+/g, '-')
 .replace(/-+/g, '-')
 .replace(/^-|-$/g, '')
 || 'unknown';
 }
 return parts[parts.length - 1] || parts[0] || 'unknown';
}

export function loadMovies(): Movie[] {
 const csvPath = resolve(process.cwd(), 'src/data/movies.csv');
 const content = readFileSync(csvPath, 'utf-8');
 const rows = parseCsv(content);

 if (rows.length < 2) return [];

 const headers = rows[0];

 return rows.slice(1).map((values) => {
 const row: Record<string, string> = {};
 headers.forEach((h, i) => (row[h] = values[i] || ''));

 return {
 id: row.id,
 url: row.url,
 ruTitle: row.ru_title,
 originTitle: row.origin_title,
 kpId: row.kp_id,
 kpRating: row.kp_rating,
 imdbId: row.imdb_id,
 imdbRating: row.imdb_rating,
 tmdbId: row.tmdb_id,
 poster: row.poster,
 backdrop: row.backdrop,
 overview: row.overview,
 year: extractYear(row.url),
 slug: extractSlug(row.url),
 type: 'movie',
 };
 }).filter((m) => m.id && m.ruTitle && m.slug);
}

export function loadSerials(): Serial[] {
 const csvPath = resolve(process.cwd(), 'src/data/serials.csv');
 const content = readFileSync(csvPath, 'utf-8');
 const rows = parseCsv(content);

 if (rows.length < 2) return [];

 const headers = rows[0];

 return rows.slice(1).map((values) => {
 const row: Record<string, string> = {};
 headers.forEach((h, i) => (row[h] = values[i] || ''));

 return {
 id: row.id,
 url: row.url,
 name: row.name,
 ename: row.ename,
 kpId: row.kp_id,
 kpRating: row.kp_rating,
 imdbId: row.imdb_id,
 imdbRating: row.imdb_rating,
 tmdbId: row.tmdb_id,
 poster: row.poster,
 backdrop: row.backdrop,
 about: row.about,
 year: extractYear(row.url),
 slug: extractSlug(row.url, row.ename || row.name),
 type: 'serial',
 };
 }).filter((s) => s.id && s.name && s.slug && s.url);
}

export function getAllContent(): ContentItem[] {
 const movies = loadMovies();
 const serials = loadSerials();
 return [...movies, ...serials].sort((a, b) => {
 const ratingA = parseFloat(a.kpRating.replace(',', '.')) || 0;
 const ratingB = parseFloat(b.kpRating.replace(',', '.')) || 0;
 return ratingB - ratingA;
 });
}

export function getTopContent(limit = 12): ContentItem[] {
 return getAllContent().slice(0, limit);
}