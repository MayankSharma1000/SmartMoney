import { api } from "../api";
import { useNotice } from "../context/Notice";
import { useMoney } from "./useMoney";
import { refresh } from "./useData";

const PATH = "/transactions";

const fieldsOf = ({ title, amount, category, date, paymentMethod, note }) => ({
  title, amount, category, date, paymentMethod, note
});

/** Adding, changing and deleting records, each with a way back. */
export const useRecords = () => {
  const notify = useNotice();
  const money = useMoney();

  const run = async (change) => {
    const answer = await change();
    await refresh();
    return answer.data;
  };

  return {
    add: async (values) => {
      const saved = await run(() => api.post(PATH, values));
      notify(`Added ${saved.title}, ${money(saved.amount)}.`, () =>
        run(() => api.delete(`${PATH}/${saved.id}`))
      );
    },

    change: async (record, values) => {
      await run(() => api.put(`${PATH}/${record.id}`, values));
      const moved = values.category !== record.category;
      notify(moved ? `Saved. ${values.title} goes in ${values.category} from now on.` : "Saved.", () => run(() => api.put(`${PATH}/${record.id}`, fieldsOf(record))));
    },

    remove: async (record) => {
      try {
        await run(() => api.delete(`${PATH}/${record.id}`));
        notify(`Deleted ${record.title}.`, () => run(() => api.post(PATH, fieldsOf(record))));
        return true;
      } catch (error) {
        notify(error.message);
        return false;
      }
    },

    categorise: async (records, category) => {
      const change = (list) => run(() => api.patch(`${PATH}/categories`, { changes: list }));
      await change(records.map(({ id }) => ({ id, category })));
      notify(`Moved ${records.length} to ${category}.`, () =>
        change(records.map(({ id, category: before }) => ({ id, category: before })))
      );
    }
  };
};
