import { renderConceptPhoto } from "../_shared/editorial";
import { canonicalRedirect, htmlPage } from "../_shared/html";
import type { FunctionContext } from "../_shared/responses";

export const onRequestGet = ({ request }: FunctionContext) => canonicalRedirect(request) || htmlPage({
  title: "展馆，斜阳",
  description: "夕照下的建筑与独行的人。Website Turns Away 概念配图。",
  page: "photo",
  body: renderConceptPhoto(),
});
