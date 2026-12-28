// Where the local beta keeps its data and which ports it uses
import { fileURLToPath } from "node:url";

export const DATA_FOLDER = fileURLToPath(new URL("../.data/", import.meta.url));
export const WEBSITE_FOLDER = fileURLToPath(new URL("../../orocare-frontend/", import.meta.url));
export const POSTGRES_PORT = 54330;
export const API_PORT = 8788;
export const WEBSITE_PORT = 5189;
