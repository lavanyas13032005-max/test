import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UsersGridDemo, mockUsers } from './UsersGridDemo';

describe('UsersGridDemo', () => {
  it('has 50 users and renders the first page', () => {
    expect(mockUsers).toHaveLength(50);
    render(<UsersGridDemo />);
    expect(screen.getByText('Showing 1–10 of 50')).toBeInTheDocument();
  });
  it('adds and deletes through the callbacks', async () => {
    const user = userEvent.setup();
    render(<UsersGridDemo />);
    await user.click(screen.getByRole('button', { name: 'Delete row 1' }));
    await user.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(screen.getByText('Showing 1–10 of 49')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add' }));
    await user.type(screen.getByLabelText('Name'), 'Zed Zed');
    await user.type(screen.getByLabelText('Email'), 'zed@example.com');
    await user.type(screen.getByLabelText('Age'), '30');
    await user.type(screen.getByLabelText('Joined'), '2024-01-02');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Showing 1–10 of 50')).toBeInTheDocument();
  });
});
