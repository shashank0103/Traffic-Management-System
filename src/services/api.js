const API_BASE = (import.meta.env.VITE_API_URL && import.meta.env.VITE_API_URL.trim()) || 'http://localhost:8000';

export async function analyzeVideo(file) {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(API_BASE + '/analyze', {
    method: 'POST',
    body: form,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || 'Analysis failed');
  }
  return res.json();
}

export async function fetchJunctions() {
  const r = await fetch(API_BASE + '/junctions');
  return r.json();
}

export async function fetchMetrics() {
  const r = await fetch(API_BASE + '/metrics');
  return r.json();
}

export async function fetchAlerts() {
  const r = await fetch(API_BASE + '/alerts');
  return r.json();
}

export async function fetchComparison() {
  const r = await fetch(API_BASE + '/comparison');
  return r.json();
}

export async function setManualOverride(enabled) {
  const r = await fetch(API_BASE + `/control/manual_override?enabled=${enabled}`, { method: 'POST' });
  return r.json();
}

export async function setEmergency(enabled) {
  const r = await fetch(API_BASE + `/control/emergency?enabled=${enabled}`, { method: 'POST' });
  return r.json();
}

export async function demoExists(id) {
  const r = await fetch(API_BASE + `/demo/exists/${id}`);
  return r.json();
}

export function apiBase() {
  return API_BASE;
}

