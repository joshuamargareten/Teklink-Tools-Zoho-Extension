const TEKLINKDESK = (function () {
    let orgId, contactId, accountId, ticketId;

    const getOrgId = () => ZOHODESK.get("portal.id").then(res => orgId = res["portal.id"]);
    const getContactId = () => ZOHODESK.get("ticket.contactId").then(res => contactId = res["ticket.contactId"]);
    const getTicketId = () => ZOHODESK.get("ticket.id").then(res => ticketId = res["ticket.id"]);
    const getAccountId = () => {
        return ZOHODESK.get("ticket.accountName").then(res => {
            const accountName = res["ticket.accountName"];
            return ZOHODESK.request({
                url: `https://desk.zoho.com/api/v1/contacts/${contactId}/accounts`,
                headers: { 'Content-Type': 'application/json' },
                type: 'GET',
                data: { orgId },
                connectionLinkName: "zohodesk2",
                postBody: {}
            }).then(res => {
                const accounts = JSON.parse(JSON.parse(res).response).statusMessage.data;
                const match = accounts.find(acc => acc.accountName === accountName);
                accountId = match ? match.id : null;
            });
        });
    };
    const init = async () => {
        await getOrgId();
        await getContactId();
        await getTicketId();
        await getAccountId();
        return TEKLINKDESK; // expose helpers after init
    };

    return {
        init,
        orgId,
        contactId,
        accountId,
        ticketId,


        getAccountName: () =>
            ZOHODESK.get("ticket.accountName").then(res => res["ticket.accountName"]),

        getAgentInfo: (userId) =>
            ZOHODESK.request({
                url: `https://desk.zoho.com/api/v1/agents/${userId}`,
                headers: { 'Content-Type': 'application/json' },
                type: 'GET',
                data: { orgId },
                connectionLinkName: "zohodesk2",
                postBody: {}
            }).then(res => JSON.parse(JSON.parse(res).response).statusMessage),

        getContactsAccounts: () =>
            ZOHODESK.request({
                url: `https://desk.zoho.com/api/v1/contacts/${contactId}/accounts`,
                headers: { 'Content-Type': 'application/json' },
                type: 'GET',
                data: { orgId },
                connectionLinkName: "zohodesk2",
                postBody: {}
            }).then(res => JSON.parse(JSON.parse(res).response).statusMessage.data),

        fetchAccount: () =>
            ZOHODESK.request({
                url: `https://desk.zoho.com/api/v1/accounts/${accountId}`,
                headers: { 'Content-Type': 'application/json' },
                type: 'GET',
                data: { orgId },
                connectionLinkName: "zohodesk2",
                postBody: {}
            }).then(res => JSON.parse(JSON.parse(res).response).statusMessage),

        fetchContact: () =>
            ZOHODESK.request({
                url: `https://desk.zoho.com/api/v1/contacts/${contactId}?include=accounts`,
                headers: { 'Content-Type': 'application/json' },
                type: 'GET',
                data: { orgId },
                connectionLinkName: "zohodesk2",
                postBody: {}
            }).then(res => JSON.parse(JSON.parse(res).response).statusMessage),

        fetchLayout: (layoutId) =>
            ZOHODESK.request({
                url: `https://desk.zoho.com/api/v1/layouts/${layoutId}`,
                headers: { 'Content-Type': 'application/json' },
                type: 'GET',
                data: { orgId },
                connectionLinkName: "zohodesk2",
                postBody: {}
            }).then(res => JSON.parse(JSON.parse(res).response).statusMessage),

        fetchThreads: () =>
            ZOHODESK.request({
                url: `https://desk.zoho.com/api/v1/tickets/${ticketId}/threads`,
                headers: { 'Content-Type': 'application/json' },
                type: 'GET',
                data: { orgId },
                connectionLinkName: "zohodesk2",
                postBody: {}
            }).then(res => JSON.parse(JSON.parse(res).response).statusMessage.data),

        fetchThreadById: (threadId) =>
            ZOHODESK.request({
                url: `https://desk.zoho.com/api/v1/tickets/${ticketId}/threads/${threadId}`,
                headers: { 'Content-Type': 'application/json' },
                type: 'GET',
                data: { orgId },
                connectionLinkName: "zohodesk2",
                postBody: {}
            }).then(res => JSON.parse(JSON.parse(res).response).statusMessage),

        searchContacts: (query) =>
            ZOHODESK.request({
                url: `https://desk.zoho.com/api/v1/contacts/search?_all=${encodeURIComponent(query)}`,
                headers: { 'Content-Type': 'application/json' },
                type: 'GET',
                data: { orgId },
                connectionLinkName: "zohodesk2",
                postBody: {}
            }).then(res => JSON.parse(JSON.parse(res).response).statusMessage.data),

        searchAccounts: (query) =>
            ZOHODESK.request({
                url: `https://desk.zoho.com/api/v1/accounts/search?_all=${encodeURIComponent(query)}`,
                headers: { 'Content-Type': 'application/json' },
                type: 'GET',
                data: { orgId },
                connectionLinkName: "zohodesk2",
                postBody: {}
            }).then(res => JSON.parse(JSON.parse(res).response).statusMessage.data),

        searchTickets: async function (params = {}) {
            try {
                const qp = new URLSearchParams();
                // sensible defaults
                qp.set("from", params.from ?? 0);
                qp.set("limit", Math.min(Math.max(params.limit ?? 25, 1), 100));

                // pass through supported keys if provided
                [
                    "departmentId", "id", "ticketNumber", "subject", "description", "status", "priority",
                    "email", "phone", "channel", "category", "assigneeId", "contactId", "accountId",
                    "productId", "contactName", "accountName", "productName", "tag", "_all",
                    "createdTimeRange", "modifiedTimeRange", "customerResponseTimeRange", "dueDateRange",
                    "sortBy"
                ].forEach(k => { if (params[k] != null) qp.set(k, params[k]); });

                const res = await ZOHODESK.request({
                    url: `https://desk.zoho.com/api/v1/tickets/search?${qp.toString()}`,
                    type: "GET",
                    headers: { "Content-Type": "application/json" },
                    connectionLinkName: "zohodesk2",
                    data: { orgId },
                    postBody: {}
                })

                const parsed = JSON.parse(JSON.parse(res).response).statusMessage;
                return parsed?.data || [];
            } catch (e) {
                console.error("searchTicketsQP error:", e);
                return [];
            }
        }

    };
})();

let TEKLINK = null; // Global helper access



ZOHODESK.extension.onload().then((App) => {
    TEKLINKDESK.init().then((helpers) => {
        TEKLINK = helpers;
        TEKLINK.App = App;
        console.log("TEKLINK helpers ready");
        document.dispatchEvent(new Event("TEKLINK_READY")); // Optional event for HTML
    }).catch(err => {
        console.error("TEKLINKDESK.init failed:", err);
    });
});