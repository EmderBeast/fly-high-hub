import { onRequestOptions as __api_chat_js_onRequestOptions } from "/home/user/fly-high-hub/functions/api/chat.js"
import { onRequestPost as __api_chat_js_onRequestPost } from "/home/user/fly-high-hub/functions/api/chat.js"

export const routes = [
    {
      routePath: "/api/chat",
      mountPath: "/api",
      method: "OPTIONS",
      middlewares: [],
      modules: [__api_chat_js_onRequestOptions],
    },
  {
      routePath: "/api/chat",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_chat_js_onRequestPost],
    },
  ]