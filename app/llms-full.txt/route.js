import { everyCamp, textFile } from "../../lib/llms.js";
export const dynamic = "force-dynamic";
export function GET() {
  return textFile(everyCamp);
}
