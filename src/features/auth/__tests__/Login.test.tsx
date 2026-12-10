import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Login } from '../Login';

const { signInMock, navigateMock } = vi.hoisted(() => ({
  signInMock: vi.fn(),
  navigateMock: vi.fn(),
}));

vi.mock('../AuthContext', () => ({
  useAuth: () => ({ signIn: signInMock }),
}));

function renderLogin() {
  return render(<Login />);
}

describe('Login', () => {
  beforeEach(() => {
    signInMock.mockReset();
    navigateMock.mockReset();
    vi.mocked(useNavigate).mockReturnValue(navigateMock);
  });

  it('authenticates before navigating to the module selector', async () => {
    signInMock.mockResolvedValue(undefined);
    renderLogin();

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: ' person@example.com ' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'correct horse battery staple' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => expect(signInMock).toHaveBeenCalledWith('person@example.com', 'correct horse battery staple'));
    expect(navigateMock).toHaveBeenCalledWith('/module-selector', { replace: true });
  });

  it('keeps the user on the login screen and reports failed authentication', async () => {
    signInMock.mockRejectedValue(new Error('Email or password is incorrect.'));
    renderLogin();

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'person@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect.');
    expect(navigateMock).not.toHaveBeenCalled();
  });
});
