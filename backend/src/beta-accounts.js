// Pretend accounts for trying the beta on your own computer. Never use these anywhere else.
// ".test" addresses can never belong to a real person. seed.js refuses to add them to a database on another computer.
// "npm run beta" lets anyone on this computer open any facility's desk as this person, without a password.
// It is never added online.
export const OPEN_DESK = { name: "Beta Staff", email: "open.desk@orocare.test" };

export const BETA_ACCOUNTS = [
    { facility: "jrbgh", role: "manager", name: "Beta Manager JRBGH", email: "manager.jrbgh@orocare.test", password: "beta-only-manager-jrbgh" },
    { facility: "jrbgh", role: "staff", name: "Beta Staff JRBGH", email: "staff.jrbgh@orocare.test", password: "beta-only-staff-jrbgh" },
    { facility: "carmen-bhc", role: "manager", name: "Beta Manager Carmen", email: "manager.carmen@orocare.test", password: "beta-only-manager-carmen" },
    { facility: "carmen-bhc", role: "staff", name: "Beta Staff Carmen", email: "staff.carmen@orocare.test", password: "beta-only-staff-carmen" },
];
