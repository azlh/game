// 让 Node 能直接 import 浏览器里那些带 ?v=NN 版本号的模块（只在生成文档时用）
export async function resolve(specifier, context, nextResolve) {
  const clean = specifier.replace(/\?v=\d+$/, '');
  return nextResolve(clean, context);
}
