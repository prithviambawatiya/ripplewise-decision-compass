import { queryOptions } from "@tanstack/react-query";
import { getWorkspace } from "./workspace.functions";

export const workspaceQuery = (userId: string) => queryOptions({
  queryKey: ["workspace", userId], queryFn: () => getWorkspace(), staleTime: 10_000,
});