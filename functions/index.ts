import { listPublicArticles } from "./_shared/content";
import { renderHome } from "./_shared/editorial";
import { htmlPage } from "./_shared/html";
import type { FunctionContext } from "./_shared/responses";

export const onRequestGet = async (context: FunctionContext) => {
  const { articles, folders } = await listPublicArticles(context.env);
  return htmlPage({
    title: "Website Turns Away",
    description: "Website Turns Away 的文章、照片和摄影手记。",
    page: "home",
    body: renderHome({ articles, folders }),
  });
};
