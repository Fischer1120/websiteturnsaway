import { listPublicArticles } from "../_shared/content";
import { articleHref } from "../_shared/editorial";
import { canonicalRedirect, contentRedirect } from "../_shared/html";
import type { FunctionContext } from "../_shared/responses";

export const onRequestGet = async ({ request, env }: FunctionContext) => {
  const redirect = canonicalRedirect(request);
  if (redirect) return redirect;

  const { articles } = await listPublicArticles(env);
  return contentRedirect(request, articles[0] ? articleHref(articles[0]) : "/articles");
};
