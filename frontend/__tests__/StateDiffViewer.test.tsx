import { render, screen } from "@testing-library/react";
import { StateDiffViewer } from "../../src/components/StateDiffViewer";

describe("StateDiffViewer", () => {
  it("shows empty message when no diffs", () => {
    render(<StateDiffViewer stateDiff={[]} />);
    expect(screen.getByText("No state changes")).toBeInTheDocument();
  });

  it("renders diff rows", () => {
    render(
      <StateDiffViewer
        stateDiff={[{ contractId: "CAAAA12345678", key: "balance", before: 100, after: 50 }]}
      />
    );
    expect(screen.getByText("balance")).toBeInTheDocument();
    expect(screen.getByText("100")).toBeInTheDocument();
    expect(screen.getByText("50")).toBeInTheDocument();
  });
});
