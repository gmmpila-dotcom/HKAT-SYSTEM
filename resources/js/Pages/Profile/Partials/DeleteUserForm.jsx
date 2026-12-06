import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import Modal from '@/Components/Modal';
import { useForm } from '@inertiajs/react';
import { useRef, useState } from 'react';

// "Delete account" card on Account settings, with a password check in a pop-up.
export default function DeleteUserForm() {
    const [confirming, setConfirming] = useState(false);
    const passwordInput = useRef(null);
    const { data, setData, delete: destroy, processing, reset, errors, clearErrors } = useForm({ password: '' });

    const closeModal = () => {
        setConfirming(false);
        clearErrors();
        reset();
    };

    const deleteUser = (e) => {
        e.preventDefault();
        destroy(route('profile.destroy'), {
            preserveScroll: true,
            onSuccess: () => closeModal(),
            onError: () => passwordInput.current?.focus(),
            onFinish: () => reset(),
        });
    };

    return (
        <section className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-white">
            <div className="flex items-start gap-3 border-b-[1.5px] border-black bg-[#FDE2DC] px-5 py-4 sm:px-8">
                <Icon name="alert" className="mt-1 h-5 w-5 shrink-0 text-[#B42318]" />
                <div>
                    <h2 className="font-display text-xl font-semibold text-gray-900 sm:text-2xl">Delete account</h2>
                    <p className="text-sm text-gray-700">Permanently close your HKAT account</p>
                </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-8">
                <p className="max-w-xl text-gray-700">
                    Deleting your account signs you out and removes your login and profile for good. This can&rsquo;t be undone.
                    If you have upcoming sessions or unpaid balances, contact the studio first.
                </p>
                <Button variant="dangerOutline" icon="trash" onClick={() => setConfirming(true)}>Delete account</Button>
            </div>

            <Modal show={confirming} onClose={closeModal} maxWidth="md">
                <form onSubmit={deleteUser}>
                    <div className="border-b-[1.5px] border-black bg-[#FDE2DC] px-5 py-4 sm:px-6">
                        <h2 className="font-display text-2xl font-bold">Delete your account?</h2>
                    </div>
                    <div className="space-y-4 px-5 py-5 sm:px-6">
                        <p className="text-gray-800">This can&rsquo;t be undone. Enter your password to confirm.</p>
                        <div>
                            <label htmlFor="delete-account-password" className="block font-medium text-gray-800">Password</label>
                            <input
                                id="delete-account-password"
                                ref={passwordInput}
                                type="password"
                                name="password"
                                autoComplete="current-password"
                                autoFocus
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                className="mt-1 block w-full rounded-2xl border border-black/40 px-4 py-3 focus:border-[#006B6B] focus:ring-[#006B6B]"
                            />
                            {errors.password && <p className="mt-2 text-sm text-red-700" role="alert">{errors.password}</p>}
                        </div>
                    </div>
                    <div className="flex flex-wrap justify-end gap-3 border-t border-black/15 px-5 py-4 sm:px-6">
                        <Button variant="secondary" onClick={closeModal} disabled={processing}>Keep my account</Button>
                        <Button type="submit" variant="danger" busy={processing} busyLabel="Deleting..." disabled={!data.password}>Delete account</Button>
                    </div>
                </form>
            </Modal>
        </section>
    );
}
