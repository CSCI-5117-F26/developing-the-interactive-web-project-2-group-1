import { MongoClient, ObjectId } from 'mongodb';
import { MONGODB_URI } from '$app/env/private';

/* initailize client and db instances */
export const client = new MongoClient(MONGODB_URI);
const DB_NAME = 'concert-journal';
export const db = client.db(DB_NAME);