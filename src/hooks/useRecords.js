import { api } from "../api";
import { useNotice } from "../context/Notice";
import { useMoney } from "./useMoney";
import { patchData, refresh } from "./useData";

const PATH = "/transactions";

const fieldsOf = ({ title, amount, category, date, paymentMethod, note }) => ({
  title, amount, category, date, paymentMethod, note
});

/* Only an unfiltered first page is sure to include a new record. */
const isNewest = (path) => {
  const search = new URLSearchParams(path.split("?")[1]);
  return !["search", "kind", "category"].some((name) => search.get(name)) && search.get("page") === "1";
};

const isList = (path) => path.startsWith(`${PATH}?`);

const total = (totals, { kind, amount }) => {
  const name = kind === "income" ? "received" : "amount";
  return { ...totals, [name]: Math.round((totals[name] + amount) * 100) / 100 };
};

/* These show a change in the lists at once. The server's own numbers follow a moment later. */
const showNew = (record) =>
  patchData(
    (path) => isList(path) && isNewest(path),
    (data, path) => {
      if (data.transactions.some(({ id }) => id === record.id)) return data;
      const at = data.transactions.findIndex(({ date }) => date <= record.date);
      const place = at < 0 ? data.transactions.length : at;
      const limit = Number(new URLSearchParams(path.split("?")[1]).get("limit"));
      return {
        ...data,
        count: data.count + 1,
        totals: total(data.totals, record),
        transactions: data.transactions.toSpliced(place, 0, record).slice(0, limit)
      };
    }
  );

const showChanged = (record) =>
  patchData(isList, (data) => ({
    ...data,
    transactions: data.transactions.map((old) => (old.id === record.id ? { ...old, ...record } : old))
  }));

const showGone = (record) =>
  patchData(isList, (data) =>
    data.transactions.some(({ id }) => id === record.id)
      ? {
          ...data,
          count: data.count - 1,
          totals: total(data.totals, { ...record, amount: -record.amount }),
          transactions: data.transactions.filter(({ id }) => id !== record.id)
        }
      : data
  );

/*
 * A record gets its id here, so a lost answer can be asked for again without
 * adding it twice. The same record keeps its id until it is saved.
 */
let unsaved = {};
const withId = (values) => {
  const key = JSON.stringify(values);
  /* Browsers offer this only on https and localhost. Without it, the server picks the id. */
  if (unsaved.key !== key) unsaved = { key, id: crypto.randomUUID?.() };
  return { ...values, id: unsaved.id };
};

/** Adding, changing and deleting records, each with a way back. */
export const useRecords = () => {
  const notify = useNotice();
  const money = useMoney();

  /* Shows the change and carries on. Nobody waits for every number to load again. */
  const run = async (change, show) => {
    const { data } = await change();
    show(data);
    refresh();
    return data;
  };

  const add = async (values) => {
    const record = withId(values);
    const saved = await run(() => api.post(PATH, record, { repeat: Boolean(record.id) }), showNew);
    unsaved = {};
    return saved;
  };

  const put = (record, values) => run(() => api.put(`${PATH}/${record.id}`, values), showChanged);
  const remove = (record) => run(() => api.delete(`${PATH}/${record.id}`), () => showGone(record));

  return {
    add: async (values) => {
      const saved = await add(values);
      notify(`Added ${saved.title}, ${money(saved.amount)}.`, () => remove(saved));
    },

    change: async (record, values) => {
      await put(record, values);
      const moved = values.category !== record.category;
      notify(moved ? `Saved. ${values.title} goes in ${values.category} from now on.` : "Saved.", () =>
        put(record, fieldsOf(record))
      );
    },

    remove: async (record) => {
      try {
        await remove(record);
        notify(`Deleted ${record.title}.`, () => add(fieldsOf(record)));
        return true;
      } catch (error) {
        notify(error.message);
        return false;
      }
    },

    categorise: async (records, category) => {
      const change = (list) =>
        run(() => api.patch(`${PATH}/categories`, { changes: list }), () => list.forEach(showChanged));
      await change(records.map(({ id }) => ({ id, category })));
      notify(`Moved ${records.length} to ${category}.`, () =>
        change(records.map(({ id, category: before }) => ({ id, category: before })))
      );
    }
  };
};
