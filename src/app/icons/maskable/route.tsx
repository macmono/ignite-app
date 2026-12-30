import { appIcon } from "@/lib/app-icon";

// Android crops "maskable" icons to a circle or squircle, so this one has a safe margin.
export function GET() {
  return appIcon(512, { padded: true });
}
