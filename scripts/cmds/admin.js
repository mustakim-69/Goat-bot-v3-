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
			en: "Add/remove operator and view operator list"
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
				"TOTAL : %1",
			alreadyAdmin:
				"\n\nALREADY OPERATOR / PROTECTED OWNER\n" +
				"━━━━━━━━━━━━━━━━\n" +
				"%2",
			removed:
				"REMOVED OPERATORS\n" +
				"━━━━━━━━━━━━━━━━\n" +
				"%2\n" +
				"━━━━━━━━━━━━━━━━\n" +
				"TOTAL : %1",
			notAdmin:
				"\n\nNOT AN OPERATOR / PROTECTED OWNER\n" +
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
		const senderID = String(event.senderID);

		if (!Array.isArray(config.adminBot)) {
			config.adminBot = [];
		}

		config.adminBot = [
			...new Set(
				config.adminBot
					.filter(uid => uid != null)
					.map(uid => String(uid))
					.filter(
						uid =>
							/^\d+$/.test(uid) &&
							!OWNER.includes(uid)
					)
			)
		];

		const isOwner = OWNER.includes(senderID);

		const saveConfig = () => {
			if (
				!global.client ||
				!global.client.dirConfig
			) {
				throw new Error(
					"global.client.dirConfig is not configured"
				);
			}

			writeFileSync(
				global.client.dirConfig,
				JSON.stringify(config, null, 2),
				"utf8"
			);
		};

		const getTargetUIDs = () => {
			let uids = [];

			if (
				event.type === "message_reply" &&
				event.messageReply?.senderID
			) {
				uids = [
					String(event.messageReply.senderID)
				];
			} else if (
				event.mentions &&
				Object.keys(event.mentions).length > 0
			) {
				uids = Object.keys(event.mentions)
					.map(String);
			} else {
				uids = args
					.slice(1)
					.filter(uid =>
						/^\d+$/.test(String(uid))
					)
					.map(String);
			}

			return [...new Set(uids)];
		};

		const getName = async uid => {
			try {
				return (
					await usersData.getName(uid)
				) || "Unknown";
			} catch {
				return "Unknown";
			}
		};

		const formatUsers = async uids =>
			Promise.all(
				uids.map(async uid =>
					`• NAME : ${await getName(uid)}\n` +
					`  UID : ${uid}`
				)
			);

		const action = String(
			args[0] || ""
		).toLowerCase();

		// ADD OPERATOR
		if (
			action === "add" ||
			action === "-a"
		) {
			if (!isOwner) {
				return message.reply(
					"❌ ONLY MAIN ADMIN CAN ADD OPERATOR."
				);
			}

			const uids = getTargetUIDs();

			if (uids.length === 0) {
				return message.reply(
					getLang("missingIdAdd")
				);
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

			if (added.length > 0) {
				try {
					saveConfig();
				} catch (error) {
					config.adminBot =
						config.adminBot.filter(
							uid => !added.includes(uid)
						);

					return message.reply(
						`❌ Failed to save config: ${error.message}`
					);
				}
			}

			const addedNames =
				await formatUsers(added);

			const alreadyNames =
				await formatUsers(already);

			return message.reply(
				(added.length > 0
					? getLang(
						"added",
						added.length,
						addedNames.join("\n")
					)
					: "") +
				(already.length > 0
					? getLang(
						"alreadyAdmin",
						already.length,
						alreadyNames.join("\n")
					)
					: "")
			);
		}

		// REMOVE OPERATOR
		if (
			action === "remove" ||
			action === "-r"
		) {
			if (!isOwner) {
				return message.reply(
					"❌ ONLY MAIN ADMIN CAN REMOVE OPERATOR."
				);
			}

			const uids = getTargetUIDs();

			if (uids.length === 0) {
				return message.reply(
					getLang("missingIdRemove")
				);
			}

			const removed = [];
			const notAdmin = [];

			for (const uid of uids) {
				if (OWNER.includes(uid)) {
					notAdmin.push(uid);
					continue;
				}

				const index =
					config.adminBot.indexOf(uid);

				if (index !== -1) {
					config.adminBot.splice(index, 1);
					removed.push(uid);
				} else {
					notAdmin.push(uid);
				}
			}

			if (removed.length > 0) {
				try {
					saveConfig();
				} catch (error) {
					config.adminBot.push(...removed);

					config.adminBot = [
						...new Set(config.adminBot)
					];

					return message.reply(
						`❌ Failed to save config: ${error.message}`
					);
				}
			}

			const removedNames =
				await formatUsers(removed);

			const notAdminNames =
				await formatUsers(notAdmin);

			return message.reply(
				(removed.length > 0
					? getLang(
						"removed",
						removed.length,
						removedNames.join("\n")
					)
					: "") +
				(notAdmin.length > 0
					? getLang(
						"notAdmin",
						notAdmin.length,
						notAdminNames.join("\n")
					)
					: "")
			);
		}

		// OPERATOR LIST
		if (
			action === "list" ||
			action === "-l"
		) {
			const ownerNames = await Promise.all(
				OWNER.map(async uid => ({
					name: await getName(uid),
					uid
				}))
			);

			const operatorNames = await Promise.all(
				config.adminBot.map(async uid => ({
					name: await getName(uid),
					uid
				}))
			);

			const ownerList = ownerNames
				.map(
					(item, index) =>
						`${index + 1}. NAME : ${item.name}\n` +
						`   UID : ${item.uid}`
				)
				.join("\n\n");

			const operatorList =
				operatorNames.length > 0
					? operatorNames
						.map(
							(item, index) =>
								`${index + 1}. NAME : ${item.name}\n` +
								`   UID : ${item.uid}`
						)
						.join("\n\n")
					: "❌ NO OPERATORS FOUND";

			return message.reply(
				`👑 MAIN ADMINS\n` +
				`━━━━━━━━━━━━━━━━\n` +
				`${ownerList}\n\n` +
				`⚡ OPERATORS (${operatorNames.length})\n` +
				`━━━━━━━━━━━━━━━━\n` +
				`${operatorList}`
			);
		}

		// CHECK USER ROLE
		if (action === "check") {
			const uid = String(args[1] || "");

			if (!/^\d+$/.test(uid)) {
				return message.reply(
					"⚠️ USAGE: ADMIN CHECK <UID>"
				);
			}

			const name = await getName(uid);
			let role = "USER";

			if (OWNER.includes(uid)) {
				role = "MAIN OWNER";
			} else if (
				config.adminBot.includes(uid)
			) {
				role = "OPERATOR";
			}

			return message.reply(
				`NAME : ${name}\n` +
				`UID : ${uid}\n` +
				`ROLE : ${role}`
			);
		}

		return message.SyntaxError();
	}
};
