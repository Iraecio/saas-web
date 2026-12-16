const serverBundlePath = '../dist/saas-web/server/server.mjs';

const loadSsrHandler = () => import(serverBundlePath);

export async function handleVercelRequest(req, res, loadHandler = loadSsrHandler) {
  const { reqHandler } = await loadHandler();
  return reqHandler(req, res);
}

export default handleVercelRequest;
