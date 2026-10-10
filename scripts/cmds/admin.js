
const { config } = global.GoatBot;
const { writeFileSync } = require("fs-extra");

const OWNER = [
	"61593074315179",
	"61593339005559"
];

module.exports = {
	config: {
		name: "admin",
		aliases: ["abal", "operator", "op"],
		version: "3.2",
		author: "〲MAMUNツ࿐ T.T o.O",
		countDown: 5,
		role: 0,
		shortDescription: {
			en: "Operator system"
		},
		longDescription: {
			en: "Add/remove operators and view operator list"
		},
		category: "box chat",
		guide: {
			en:
				"{pn} add <uid/@tag/reply>\n" +
				"{pn} remove <uid/@tag/reply>\n" +
				"{pn} list\n" +
				"{pn} check <uid>"
		}
	},

	langs: {
		en: {
			missingIdAdd:
				"⚠️ PLEASE ENTER UID, TAG OR REPLY.",
			missingIdRemove:
				"⚠️ PLEASE ENTER UID, TAG OR REPLY.",
			added:
				"ADDED OPERATORS\n" +
				"━━━━━━━━━━━━━━━━\n" +
				"%2\n" +
				"━━━━━━━━━━━━━━━━\n" +
				"TOTAL: %1",
			alreadyAdmin:
				"\n\nALREADY OPERATOR\n" +
				"━━━━━━━━━━━━━━━━\n" +
				"%2",
			removed:
				"REMOVED OPERATORS\n" +
				"━━━━━━━━━━━━━━━━\n" +
				"%2\n" +
				"━━━━━━━━━━━━━━━━\n" +
				"TOTAL: %1",
			notAdmin:
				"\n\nNOT AN OPERATOR\n" +
				"━━━━━━━━━━━━━━━━\n" +
				"%2"
		}
	},

	onStart: async function ({
		message,
		args,
		usersData,
		event,
		getLang
	}) {
		const senderID = String(event.senderID || "");
		const isOwner = OWNER.includes(senderID);

		if (!Array.isArray(config.adminBot)) {
			config.adminBot = [];
		}

		// Normalize UIDs and remove duplicates.
		config.adminBot = [
			...new Set(
				config.adminBot
					.filter(uid => uid != null)
					.map(uid => String(uid).trim())
					.filter(uid => /^\d+$/.test(uid))
					.filter(uid => !OWNER.includes(uid))
			)
		];

		// Save configuration.
		const saveConfig = () => {
			const filePath = global.client?.dirConfig;

			if (!filePath) {
				throw new Error("Config file path is missing.");
			}

			writeFileSync(
				filePath,
				JSON.stringify(config, null, 2),
				"utf8"
			);
		};

		// Get UID from reply, mention or command arguments.
		const getTargetUIDs = () => {
			let uids = [];

			if (event.messageReply?.senderID) {
				uids = [String(event.messageReply.senderID)];
			} else if (
				event.mentions &&
				Object.keys(event.mentions).length > 0
			) {
				uids = Object.keys(event.mentions).map(String);
			} else {
				uids = args
					.slice(1)
					.map(uid => String(uid).trim())
					.filter(uid => /^\d+$/.test(uid));
			}

			return [...new Set(uids)];
		};

		const getName = async uid => {
			try {
				return await usersData.getName(uid) || "Unknown";
			} catch (error) {
				return "Unknown";
			}
		};

		const formatUsers = async uids => {
			return Promise.all(
				uids.map(async uid => {
					const name = await getName(uid);
					return `• NAME: ${name}\n  UID: ${uid}`;
				})
			);
		};

		const command = String(args[0] || "").toLowerCase();

		// ADD OPERATOR
		if (["add", "-a"].includes(command)) {
			if (!isOwner) {
				return message.reply(
					"❌ ONLY MAIN ADMIN CAN ADD OPERATORS."
				);
			}

			const uids = getTargetUIDs();

			if (!uids.length) {
				return message.reply(getLang("missingIdAdd"));
			}

			const added = [];
			const already = [];

			for (const uid of uids) {
				if (
					OWNER.includes(uid) ||
					config.adminBot.includes(uid)
				) {
					already.push(uid);
				} else {
					config.adminBot.push(uid);
					added.push(uid);
				}
			}

			if (added.length) {
				try {
					saveConfig();
				} catch (error) {
					config.adminBot = config.adminBot.filter(
						uid => !added.includes(uid)
					);

					console.error("[admin] Save error:", error);

					return message.reply(
						"❌ CONFIG SAVE FAILED. CHECK BOT LOG."
					);
				}
			}

			let reply = "";

			if (added.length) {
				reply += getLang(
					"added",
					added.length,
					(await formatUsers(added)).join("\n")
				);
			}

			if (already.length) {
				reply += getLang(
					"alreadyAdmin",
					already.length,
					(await formatUsers(already)).join("\n")
				);
			}

			return message.reply(reply);
		}

		// REMOVE OPERATOR
		if (["remove", "-r"].includes(command)) {
			if (!isOwner) {
				return message.reply(
					"❌ ONLY MAIN ADMIN CAN REMOVE OPERATORS."
				);
			}

			const uids = getTargetUIDs();

			if (!uids.length) {
				return message.reply(getLang("missingIdRemove"));
			}

			const removed = [];
			const notAdmin = [];

			for (const uid of uids) {
				if (OWNER.includes(uid)) {
					notAdmin.push(uid);
					continue;
				}

				const index = config.adminBot.indexOf(uid);

				if (index !== -1) {
					config.adminBot.splice(index, 1);
					removed.push(uid);
				} else {
					notAdmin.push(uid);
				}
			}

			if (removed.length) {
				try {
					saveConfig();
				} catch (error) {
					config.adminBot.push(...removed);
					config.adminBot = [...new Set(config.adminBot)];

					console.error("[admin] Save error:", error);

					return message.reply(
						"❌ CONFIG SAVE FAILED. CHECK BOT LOG."
					);
				}
			}

			let reply = "";

			if (removed.length) {
				reply += getLang(
					"removed",
					removed.length,
					(await formatUsers(removed)).join("\n")
				);
			}

			if (notAdmin.length) {
				reply += getLang(
					"notAdmin",
					notAdmin.length,
					(await formatUsers(notAdmin)).join("\n")
				);
			}

			return message.reply(reply);
		}

		// OPERATOR LIST
		if (["list", "-l"].includes(command)) {
			const ownerList = await formatUsers(OWNER);

			const operators = await Promise.all(
				config.adminBot.map(async (uid, index) => {
					const name = await getName(uid);

					return (
						`${index + 1}️⃣ 👑 NAME: ${name}\n` +
						`   🆔 UID: ${uid}`
					);
				})
			);

			const list =
				`(✪ MAIN ADMIN ✪)\n\n` +
				`${ownerList.join("\n\n")}\n\n` +
				`⚡ OPERATORS\n` +
				`━━━━━━━━━━━━━━━━\n` +
				`${
					operators.length
						? operators.join("\n\n")
						: "❌ NO OPERATORS FOUND"
				}`;

			return message.reply(list);
		}

		// CHECK UID
		if (command === "check") {
			const uid = String(args[1] || "").trim();

			if (!/^\d+$/.test(uid)) {
				return message.reply(
					"⚠️ USAGE: ADMIN CHECK <UID>"
				);
			}

			const name = await getName(uid);

			if (OWNER.includes(uid)) {
				return message.reply(
					`👑 NAME: ${name}\n` +
					`🆔 UID: ${uid}\n` +
					`ROLE: MAIN OWNER`
				);
			}

			if (config.adminBot.includes(uid)) {
				return message.reply(
					`⚡ NAME: ${name}\n` +
					`🆔 UID: ${uid}\n` +
					`ROLE: OPERATOR`
				);
			}

			return message.reply(
				`👤 NAME: ${name}\n` +
				`🆔 UID: ${uid}\n` +
				`ROLE: USER`
			);
		}

		return message.SyntaxError();
	}
};
