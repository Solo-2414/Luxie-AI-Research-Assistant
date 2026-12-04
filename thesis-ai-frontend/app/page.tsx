import type { Metadata } from "next"
import { APP_NAME } from "@/lib/config"

export const metadata: Metadata = {
  title: `Research, Made Clear | ${APP_NAME}`,
}

export { default } from "./landing/page"
