export function sessionRoles(roles) {
  const list = Array.isArray(roles) ? roles : typeof roles === "string" ? roles.split(",") : [];
  return list.filter(role => typeof role === "string")
    .map(role => role.trim().toUpperCase().replace(/^ROLE_/, ""));
}

export function loginDestination(user, from) {
  const roles = sessionRoles(user?.roles);
  if (roles.includes("ADMIN")) return "/admin/dashboard";
  if (roles.includes("RECEPTIONIST")) return "/reception";
  if (roles.includes("DOCTOR")) {
    if (user.accountStatus === "COMPLETE") return "/doctor/dashboard";
    if (["PENDING", "REJECTED"].includes(user.accountStatus)) return "/doctor/afterReview";
    return "/doctor/doctorOnboarding";
  }
  // Only return patients to an internal, non-privileged page.
  if (typeof from !== "string" || !from.startsWith("/") || from.startsWith("//") || from.includes("\\")
      || /^\/(admin|doctor|auth|forget|reception)(\/|$)/i.test(from)) return "/";
  return from;
}
