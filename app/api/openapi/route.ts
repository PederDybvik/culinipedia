import { openApiSpec } from "../../../src/server/openapi";

export async function GET() {
    return Response.json(openApiSpec);
}
