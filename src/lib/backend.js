// src/lib/backend.js — the app's backend handles (Supabase).
// Pages import { auth, db, storage } from here; the implementations
// live in ./auth, ./db and ./storage.
export { auth } from "./auth";
export { db } from "./db";
export { storage } from "./storage";
export { supabase, supabaseConfigured } from "./supabaseClient";
