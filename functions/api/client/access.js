import {access,reply} from "../../../chat-api/access.js";
export async function onRequestGet({request,env}) {
  return reply(await access(request,env));
}
