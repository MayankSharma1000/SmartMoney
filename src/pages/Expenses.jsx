import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import {
  FaMagnifyingGlass,
  FaPlus,
  FaTrash,
  FaXmark,
  FaWallet,
  FaArrowTrendUp,
  FaReceipt,
  FaCoins,
  FaChevronLeft,
  FaChevronRight,
  FaSliders
} from "react-icons/fa6";

import AppShell from "../components/layout/AppShell/AppShell";
import { categories } from "../constants/categories";
import { PAYMENT_METHODS } from "../../shared/options.mjs";
import { ITEMS_PER_PAGE } from "../constants/pagination";
import { categoryIcons } from "../utils/categoryIcons.jsx";

import {
  addExpense,
  deleteExpense
} from "../services/expenseService.js";

import "../styles/pages/expenses.css";
import { useExpenseList } from "../hooks/useExpenseList";
import { useMoney } from "../hooks/useMoney";
import { formatDate } from "../utils/formatDate";
import { pageNumbers } from "../utils/pageNumbers";


function Expenses() {
  const formatCurrency = useMoney();
  const [searchParams, setSearchParams] = useSearchParams();

  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [searchText, setSearchText] = useState(
    searchParams.get("search") || ""
  );

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedPayment, setSelectedPayment] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);

  const [formData, setFormData] = useState({
    title: "",
    category: "",
    amount: "",
    date: "",
    note: "",
    paymentMethod: "UPI"
  });

  const {
    expenses,
    count,
    page: shownPage,
    pages: totalPages,
    totals,
    loading,
    error: loadError,
    reload
  } = useExpenseList({
    page: currentPage,
    search: searchText.trim(),
    category: selectedCategory,
    paymentMethod: selectedPayment
  });

  const isFiltered =
    Boolean(searchText.trim()) ||
    selectedCategory !== "All" ||
    selectedPayment !== "All";

  useEffect(() => {
    setSearchText(searchParams.get("search") || "");
  }, [searchParams]);

  const resultStart = count ? (shownPage - 1) * ITEMS_PER_PAGE + 1 : 0;
  const resultEnd = Math.min(shownPage * ITEMS_PER_PAGE, count);

  const handleSearchChange = (value) => {
    setCurrentPage(1);
    setSearchText(value);

    if (value.trim()) {
      setSearchParams({ search: value });
    } else {
      setSearchParams({});
    }
  };

  const clearFilters = () => {
    setSearchText("");
    setSelectedCategory("All");
    setSelectedPayment("All");
    setCurrentPage(1);
    setSearchParams({});
  };

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();

    try {
      setSubmitLoading(true);
      setError("");

      await addExpense({
        ...formData,
        amount: Number(formData.amount)
      });

      setFormData({
        title: "",
        category: "",
        amount: "",
        date: "",
        note: "",
        paymentMethod: "UPI"
      });

      setShowForm(false);
      if (currentPage === 1) await reload();
      else setCurrentPage(1);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to add expense. Please try again."
      );
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this expense?"
    );

    if (!confirmed) return;

    try {
      setError("");
      await deleteExpense(id);
      await reload();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to delete expense. Please try again."
      );
    }
  };

  return (
    <AppShell>
      <div className="transactions-page">
        <header className="transactions-header">
          <div>
            <h1>Transactions</h1>
            <p>Track. Understand. Optimize.</p>
          </div>

          <button
            className="add-expense-primary"
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
          >
            {showForm ? <FaXmark /> : <FaPlus />}
            {showForm ? "Close" : "Add Expense"}
          </button>
        </header>

        {(error || loadError) && (
          <div className="expenses-error" role="alert">
            {error || loadError}
          </div>
        )}

        {showForm && (
          <section className="expense-entry-panel">
            <div className="expense-entry-heading">
              <div>
                <span className="section-eyebrow">NEW TRANSACTION</span>
                <h2>Add an expense</h2>
              </div>

              <button
                type="button"
                className="expense-form-close"
                onClick={() => setShowForm(false)}
                aria-label="Close expense form"
              >
                <FaXmark />
              </button>
            </div>

            <form
              className="premium-expense-form"
              onSubmit={handleAddExpense}
            >
              <input
                type="text"
                name="title"
                placeholder="Transaction title"
                value={formData.title}
                onChange={handleChange}
                required
              />

              <input
                type="number"
                name="amount"
                placeholder="Amount"
                value={formData.amount}
                onChange={handleChange}
                min="0"
                step="0.01"
                required
              />

              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                required
              >
                <option value="" disabled>
                  Category
                </option>

                {categories
                  .filter((category) => category !== "All")
                  .map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
              </select>

              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
              />

              <select
                name="paymentMethod"
                value={formData.paymentMethod}
                onChange={handleChange}
              >
                {PAYMENT_METHODS.filter((method) => method !== "Auto Debit").map((method) => (
                  <option key={method}>{method}</option>
                ))}
              </select>

              <input
                type="text"
                name="note"
                placeholder="Note (optional)"
                value={formData.note}
                onChange={handleChange}
              />

              <button
                className="expense-save-button"
                type="submit"
                disabled={
                  submitLoading ||
                  !formData.title ||
                  !formData.amount ||
                  !formData.category
                }
              >
                <FaPlus />
                {submitLoading ? "Adding..." : "Add Transaction"}
              </button>
            </form>
          </section>
        )}

        <section className="expense-stat-grid">
          <article className="expense-stat-card">
            <div className="stat-icon">
              <FaWallet />
            </div>
            <div>
              <span>{isFiltered ? "Total for these filters" : "Total Expenses"}</span>
              <strong>{formatCurrency(totals.amount)}</strong>
            </div>
          </article>

          <article className="expense-stat-card">
            <div className="stat-icon">
              <FaArrowTrendUp />
            </div>
            <div>
              <span>Average per spending day</span>
              <strong>{formatCurrency(Math.round(totals.perSpendingDay))}</strong>
            </div>
          </article>

          <article className="expense-stat-card">
            <div className="stat-icon">
              <FaReceipt />
            </div>
            <div>
              <span>Transactions</span>
              <strong>{count}</strong>
            </div>
          </article>

          <article className="expense-stat-card">
            <div className="stat-icon">
              <FaCoins />
            </div>
            <div>
              <span>Highest Expense</span>
              <strong>{formatCurrency(totals.highest)}</strong>
            </div>
          </article>
        </section>

        <section className="transactions-panel">
          <div className="transactions-panel-heading">
            <div>
              <span className="section-eyebrow">ACTIVITY</span>
              <h2>Transaction History</h2>
            </div>

            <span className="transaction-count">
              {count} {count === 1 ? "record" : "records"}
            </span>
          </div>

          <div className="expense-toolbar">
            <div className="expense-filter-grid">
              <div className="premium-search">
                <FaMagnifyingGlass />
                <input
                  type="text"
                  placeholder="Search transactions..."
                  value={searchText}
                  onChange={(e) =>
                    handleSearchChange(e.target.value)
                  }
                />
              </div>

              <div className="filter-control">
                <FaSliders />
                <select
                  aria-label="Filter by category"
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  {categories.map((category) => (
                    <option key={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-control payment-filter-control">
                <FaWallet />
                <select
                  aria-label="Filter by payment method"
                  value={selectedPayment}
                  onChange={(e) => {
                    setSelectedPayment(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option>All</option>
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method}>{method}</option>
                  ))}
                </select>
              </div>
            </div>

            {isFiltered && (
              <button
                className="clear-filter-button"
                type="button"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            )}
          </div>

          {loading ? (
            <div className="expenses-empty-state">
              Loading transactions...
            </div>
          ) : count === 0 ? (
            <div className="expenses-empty-state">
              {loadError
                ? "Your expenses are not loaded."
                : isFiltered
                  ? "No transactions match your filters."
                  : "No transactions yet. Add your first expense."}
            </div>
          ) : (
            <>
              <div className="transaction-table-shell">
                <div className="transaction-table-header">
                  <span>DATE</span>
                  <span>TITLE</span>
                  <span>CATEGORY</span>
                  <span>PAYMENT</span>
                  <span>ABOUT</span>
                  <span className="table-heading-amount">
                    AMOUNT
                  </span>
                  <span className="table-heading-action">
                    ACTION
                  </span>
                </div>

                <div className="transaction-list">
                  {expenses.map((expense) => (
                    <article
                      className="premium-transaction-row"
                      key={expense.id}
                    >
                      <div className="transaction-date-cell">
                        {formatDate(expense.date) || "No date"}
                      </div>

                      <div className="transaction-title-cell">
                        <div
                          className={`premium-category-icon category-${(
                            expense.category || "Other"
                          )
                            .toLowerCase()
                            .replace(/\s+/g, "-")}`}
                        >
                          {categoryIcons[expense.category] ||
                            categoryIcons.Other}
                        </div>

                        <div className="transaction-copy">
                          <h3>{expense.title}</h3>
                          <span>Expense transaction</span>
                        </div>
                      </div>

                      <div className="transaction-category-cell">
                        <span
                          className={`category-badge category-badge-${(
                            expense.category || "Other"
                          )
                            .toLowerCase()
                            .replace(/\s+/g, "-")}`}
                        >
                          {expense.category || "Other"}
                        </span>
                      </div>

                      <div className="transaction-payment-cell">
                        <span className="payment-badge">
                          {expense.paymentMethod || "UPI"}
                        </span>
                      </div>

                      <div
                        className="transaction-about-cell"
                        title={expense.note || "No note added"}
                      >
                        {expense.note || "No note added"}
                      </div>

                      <strong className="transaction-amount">
                        -{formatCurrency(expense.amount)}
                      </strong>

                      <div className="transaction-action-cell">
                        <button
                          className="transaction-delete"
                          type="button"
                          onClick={() =>
                            handleDelete(expense.id)
                          }
                          aria-label={`Delete ${expense.title}`}
                        >
                          <FaTrash />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>

              <footer className="transaction-pagination">
                <p>
                  Showing <strong>{resultStart}</strong> to{" "}
                  <strong>{resultEnd}</strong> of{" "}
                  <strong>{count}</strong>{" "}
                  results
                </p>

                <div className="pagination-controls">
                  <button
                    type="button"
                    disabled={shownPage === 1}
                    onClick={() =>
                      setCurrentPage(shownPage - 1)
                    }
                    aria-label="Previous page"
                  >
                    <FaChevronLeft />
                  </button>

                  {pageNumbers(shownPage, totalPages).map((page, index) =>
                    page === null ? (
                      <span key={`gap-${index}`} aria-hidden="true">
                        …
                      </span>
                    ) : (
                      <button
                        type="button"
                        key={page}
                        className={shownPage === page ? "active" : ""}
                        aria-current={shownPage === page ? "page" : undefined}
                        onClick={() => setCurrentPage(page)}
                      >
                        {page}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    disabled={shownPage === totalPages}
                    onClick={() =>
                      setCurrentPage(shownPage + 1)
                    }
                    aria-label="Next page"
                  >
                    <FaChevronRight />
                  </button>
                </div>
              </footer>
            </>
          )}
        </section>
      </div>
    </AppShell>
  );
}

export default Expenses;
