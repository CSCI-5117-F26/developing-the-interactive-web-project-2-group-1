import { MongoClient, ObjectId } from 'mongodb';
import { MONGODB_URI } from '$app/env/private';
import { attachDatabasePool } from "@vercel/functions";

/* initailize client and db instances */
export const client = new MongoClient(MONGODB_URI);
attachDatabasePool(client); //tell Vercel about the pool.

const DB_NAME = 'concert-journal';
export const db = client.db(DB_NAME);