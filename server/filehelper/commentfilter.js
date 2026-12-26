const badwords = ["fuck", "fucking", "shit", "bitch", "asshole", "gandu", "harami"]; // this abusive are just examples. there should be a dictionary :-) 

export const checkcomment = (text = "", max = 500) => {
  const body = text.trim();
  if (!body) return "Comment is empty";
  if (body.length > max) return "Comment is too long";
  const emojionly = /^(\p{Extended_Pictographic}|\uFE0F|\s){1,10}$/u.test(body);
  if (!/[\p{L}\p{N}]/u.test(body) && !emojionly) return "Only special characters are not allowed";
  if (/([^\p{L}\p{M}\p{N}\s])\1{5,}/u.test(body) || /(.)\1{14,}/u.test(body))
    return "Too many repeated characters";
  const words = body.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u);
  if (words.some((word) => badwords.includes(word))) return "Abusive words are not allowed";
  if ((body.match(/https?:\/\/|www\./gi) || []).length > 1) return "Too many links";
  return null;
};
