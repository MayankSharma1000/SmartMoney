import { useState } from "react";

import AppShell from "@/components/layout/AppShell";
import EmptyState from "@/components/shared/EmptyState";
import Section from "@/components/shared/Section";

import AIInsights from "../components/Dashboard/AIInsights";
import ChartsSection from "../components/Dashboard/ChartsSection";
import DashboardHeader from "../components/Dashboard/DashboardHeader";
import DashboardSkeleton from "../components/Dashboard/DashboardSkeleton";
import QuickActions from "../components/Dashboard/QuickActions";
import RecentTransactions from "../components/Dashboard/RecentTransactions";

import BudgetProgress from "../components/Dashboard/widgets/BudgetProgress";
import InvestmentSummary from "../components/Dashboard/widgets/InvestmentSummary";
import SavingsProgress from "../components/Dashboard/widgets/SavingsProgress";

import { useAuth } from "../context/AuthContext";
import { useFinancialReport } from "../hooks/useFinancialReport";

function Dashboard() {
  const { user } = useAuth();

  const {
    dashboardData,
    budgetStats,
    insights,
    exportPDF,
    exportExcel,
    loading,
    error,
    reload,
  } = useFinancialReport();

  const [exportError, setExportError] = useState("");

  const handleExport = async () => {
    try {
      setExportError("");
      await exportPDF();
      await exportExcel();
    } catch {
      setExportError("The reports could not be created. Please try again.");
    }
  };

  if (loading) {
    return (
      <AppShell>
        <DashboardSkeleton />
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell>
        <EmptyState
          title="We could not load your dashboard"
          description={error}
          actionText="Try again"
          onAction={reload}
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="dashboard-page">

        <DashboardHeader
          user={user}
          dashboardData={dashboardData}
        />

        <Section
          title="Quick Actions"
          subtitle="Everything you need, one click away."
        >
          <QuickActions
            onExport={handleExport}
            exportLoading={loading}
          />

          {exportError && <p role="alert">{exportError}</p>}
        </Section>

        <Section
          title="Financial Overview"
          subtitle="Your core financial position at a glance."
        >
          <div className="financial-control-center">

            <BudgetProgress
              monthlyBudget={dashboardData.monthlyBudget || 0}
              spent={budgetStats?.spent || 0}
              remaining={budgetStats?.remaining || 0}
              overspent={budgetStats?.overspent || 0}
              percentageUsed={budgetStats?.percentageUsed || 0}
            />

            <SavingsProgress
              currentAmount={
                dashboardData?.totalSavings || 0
              }
              targetAmount={
                dashboardData?.totalSavingsTarget || 0
              }
            />

            <InvestmentSummary
              portfolioValue={
                dashboardData?.currentInvestmentValue || 0
              }
              investedAmount={
                dashboardData?.totalInvested || 0
              }
            />

          </div>
        </Section>

        <Section
          title="Financial Analytics"
          subtitle="Understand where your money is going."
        >
          <ChartsSection
            dashboardData={dashboardData}
          />
        </Section>

        <Section
          title="Activity & Intelligence"
          subtitle="Your latest activity and financial observations."
        >
          <div className="dashboard-activity-grid">

            <RecentTransactions
              transactions={
                dashboardData?.recentTransactions || []
              }
            />

            <AIInsights
              insights={insights}
            />

          </div>
        </Section>

      </div>
    </AppShell>
  );
}

export default Dashboard;
