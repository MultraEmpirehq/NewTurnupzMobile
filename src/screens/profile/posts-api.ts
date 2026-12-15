import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteData, getData, patchData, postData } from "@/api";

/** Mirrors the backend's post shape (posts.service.ts). */
export type TPost = {
  id: string;
  caption: string | null;
  createdAt: string;
  author: { id: string; name: string; username: string | null; image: string | null };
  event: { id: string; name: string } | null;
  showName: boolean;
  media: { id: string; url: string; type: "image" | "video"; durationSeconds: number | null }[];
  mine: boolean;
  /** The author and admins only: taken down, and why. */
  removed: { at: string; reason: string | null; byTeam: boolean } | null;
  /** The author's own: the organiser took it off the event page. */
  hiddenFromEvent?: boolean;
  likes: number;
  comments: number;
  /** Who the author lets comment; "off" hides the comment box. */
  commentsFrom?: TPostCommenters;
  likedByMe: boolean;
  /** People tagged in it. */
  tags: { id: string; name: string; username: string | null }[];
  /** You're tagged in it: whether you hid it from your Tagged tab. */
  myTag: { hidden: boolean } | null;
};

type TPostsPage = { locked: boolean; total: number; items: TPost[]; nextCursor: string | null };

/** Their posts, the ones they're tagged in, or just the last 24 hours (their circle). */
type TWhichPosts = "posts" | "tagged" | "recent";

const key = (username?: string | null, which: TWhichPosts = "posts") =>
  which === "posts" ? ["posts", "user", username] : ["posts", "user", username, which];

/** Someone's posts, newest first (locked when their profile is private to you). */
export const useProfilePosts = (username?: string | null, which: TWhichPosts = "posts") =>
  useInfiniteQuery({
    queryKey: key(username, which),
    enabled: !!username,
    initialPageParam: "",
    queryFn: async ({ pageParam }) => {
      const { data } = await getData<TPostsPage>(
        `/posts/user/${encodeURIComponent(username!)}${which === "tagged" ? "/tagged" : ""}`,
        { params: { cursor: pageParam || undefined, recent: which === "recent" || undefined } }
      );
      return data?.data ?? { locked: false, total: 0, items: [], nextCursor: null };
    },
    getNextPageParam: (last) => last.nextCursor || undefined,
    // An older api without posts just shows none.
    retry: false
  });

export const useRefreshPosts = (username?: string | null) => {
  const queryClient = useQueryClient();
  // The person's posts and Tagged lists (and the feed, which shows the same posts).
  return () => void queryClient.invalidateQueries({ queryKey: ["posts"] });
};

export const deletePost = (id: string) => deleteData(`/posts/${id}`);

/** What can be wrong with a post (the api's POST_REPORT_REASONS). */
export const POST_REPORT_REASONS = [
  { value: "spam", label: "Spam or scam" },
  { value: "nudity", label: "Nudity" },
  { value: "harassment", label: "Bullying or harassment" },
  { value: "violence", label: "Violence" },
  { value: "hate", label: "Hate" },
  { value: "false_info", label: "False information" },
  { value: "not_from_event", label: "Not from this event" },
  { value: "other", label: "Something else" }
] as const;

export const reportPost = (id: string, body: { reasons: string[]; details?: string }) =>
  postData(`/posts/${id}/report`, body);



export type TComment = {
  id: string;
  parentId: string | null;
  /** null once removed. */
  body: string | null;
  removed: boolean;
  createdAt: string;
  author: { id: string; name: string; username: string | null; image: string | null };
  mine: boolean;
  byPostAuthor: boolean;
  canRemove: boolean;
};

export const togglePostLike = async (id: string) =>
  (await postData<object, { liked: boolean; likes: number }>(`/posts/${id}/like`, {})).data?.data;

/** A post's comments, oldest first; replies carry what they answer. */
export const usePostComments = (postId: string | null) =>
  useInfiniteQuery({
    queryKey: ["posts", postId, "comments"],
    enabled: !!postId,
    initialPageParam: "",
    queryFn: async ({ pageParam }) => {
      const { data } = await getData<{ items: TComment[]; nextCursor: string | null }>(
        `/posts/${postId}/comments${pageParam ? `?cursor=${pageParam}` : ""}`
      );
      return data?.data ?? { items: [], nextCursor: null };
    },
    getNextPageParam: (last) => last.nextCursor || undefined
  });

export const addPostComment = async (postId: string, body: string, parentId?: string) =>
  (await postData<object, TComment>(`/posts/${postId}/comments`, { body, ...(parentId ? { parentId } : {}) })).data?.data;

export const removePostComment = (commentId: string) => deleteData(`/posts/comments/${commentId}`);

/** Take yourself off a post you're tagged in. */
export const removeMyTag = (postId: string) => deleteData(`/posts/${postId}/tags/me`);

/** Keep a post you're tagged in off your Tagged tab, or show it again. */
export const setMyTagHidden = (postId: string, hidden: boolean) => patchData(`/posts/${postId}/tags/me`, { hidden });

/** "with Ada", "with Ada and Chidi", "with Ada and 2 others". */
export const taggedLine = (tags: TPost["tags"]) =>
  !tags.length
    ? ""
    : tags.length === 1
      ? `with ${tags[0].name}`
      : tags.length === 2
        ? `with ${tags[0].name} and ${tags[1].name}`
        : `with ${tags[0].name} and ${tags.length - 1} others`;

/** A circle at the top of Home: someone (or you) who posted lately. */
export type TCircle = {
  id: string;
  name: string;
  username: string | null;
  image: string | null;
  /** Posts in the last 24 hours. */
  posts: number;
  latestAt: string | null;
  /** Has posts in there: a blue ring. */
  fresh: boolean;
};

/** You, then the people you follow who posted in the last 24 hours, most recent first. */
export const usePostCircles = (enabled: boolean) =>
  useQuery({
    queryKey: ["posts", "circles"],
    enabled,
    queryFn: async () => {
      const { data } = await getData<{ me: TCircle | null; people: TCircle[] }>("/posts/circles");
      return data?.data ?? { me: null, people: [] };
    },
    // An older api without circles just shows none.
    retry: false
  });

/* -------------------------------------------- who saw it, who sees them */

export type TPostPerson = { id: string; name: string; username: string | null; image: string | null };

/** You opened someone's post: they see you in "Seen by" (once; never on your own). */
export const recordPostView = (id: string) => postData(`/posts/${id}/view`, {}).catch(() => undefined);

/** Your post: who saw it and who liked it, likes first. */
export const usePostViewers = (postId: string | null) =>
  useQuery({
    queryKey: ["posts", "viewers", postId],
    enabled: !!postId,
    queryFn: async () =>
      (await getData<{ views: number; likes: number; people: (TPostPerson & { at: string; liked: boolean })[] }>(`/posts/${postId}/viewers`))
        .data?.data ?? { views: 0, likes: 0, people: [] }
  });

/** Who can comment on your posts. */
export type TPostCommenters = "everyone" | "following" | "off";

export type TPostLists = {
  audience: "followers" | "close_friends";
  comments?: TPostCommenters;
  closeFriends: TPostPerson[];
  hidden: TPostPerson[];
  muted: TPostPerson[];
};
export type TPostList = "close_friend" | "hidden" | "muted";

/** Who sees your posts, and the people on each of your lists. */
export const usePostPrivacy = (enabled = true) =>
  useQuery({
    queryKey: ["posts", "privacy"],
    enabled,
    queryFn: async () => (await getData<TPostLists>("/posts/privacy")).data?.data ?? null
  });

/** People who follow you, to pick from (q to search). */
export const usePrivacyPeople = (q: string, enabled = true) =>
  useQuery({
    queryKey: ["posts", "privacy", "people", q],
    enabled,
    queryFn: async () => (await getData<TPostPerson[]>(`/posts/privacy/people?q=${encodeURIComponent(q)}`)).data?.data ?? []
  });

/** Change the setting or a list; the lists and circles refresh. */
export const usePostPrivacyActions = () => {
  const queryClient = useQueryClient();
  const settle = (data?: TPostLists | null) => {
    if (data) queryClient.setQueryData(["posts", "privacy"], data);
    void queryClient.invalidateQueries({ queryKey: ["posts", "circles"] });
  };
  return {
    setAudience: async (audience: TPostLists["audience"]) =>
      settle((await patchData<{ audience: string }, TPostLists>("/posts/privacy", { audience })).data?.data),
    setComments: async (comments: TPostCommenters) =>
      settle((await patchData<{ comments: string }, TPostLists>("/posts/privacy", { comments })).data?.data),
    add: async (list: TPostList, userId: string) =>
      settle((await postData<Record<string, never>, TPostLists>(`/posts/privacy/${list}/${userId}`, {})).data?.data),
    remove: async (list: TPostList, userId: string) =>
      settle((await deleteData<TPostLists>(`/posts/privacy/${list}/${userId}`)).data?.data ?? undefined)
  };
};
