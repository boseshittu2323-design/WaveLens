import { render, screen, fireEvent } from "@testing-library/react";
import { ReplayControls } from "../../src/components/ReplayControls";

describe("ReplayControls", () => {
  it("disables rewind/back when at step 0", () => {
    render(<ReplayControls total={5} current={0} onChange={() => {}} />);
    expect(screen.getByTitle("Rewind")).toBeDisabled();
    expect(screen.getByTitle("Step back")).toBeDisabled();
  });

  it("disables forward/end when at last step", () => {
    render(<ReplayControls total={5} current={4} onChange={() => {}} />);
    expect(screen.getByTitle("Step forward")).toBeDisabled();
    expect(screen.getByTitle("Skip to end")).toBeDisabled();
  });

  it("calls onChange with next step on forward click", () => {
    const onChange = jest.fn();
    render(<ReplayControls total={5} current={2} onChange={onChange} />);
    fireEvent.click(screen.getByTitle("Step forward"));
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it("calls onChange with 0 on rewind", () => {
    const onChange = jest.fn();
    render(<ReplayControls total={5} current={3} onChange={onChange} />);
    fireEvent.click(screen.getByTitle("Rewind"));
    expect(onChange).toHaveBeenCalledWith(0);
  });
});
