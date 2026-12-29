"""Read-only/minimal local probe; perform no privileged configuration or network calls."""
import ctypes, errno, json, os, platform, resource, sys
if platform.system() != "Linux" or platform.machine() != "x86_64":
    print(json.dumps({"ready": False, "reason": "probe supports Linux x86_64 only"}))
    sys.exit(2)
# Linux x86_64 io_uring_setup syscall number. A zero-initialized parameter block.
libc = ctypes.CDLL(None, use_errno=True)
params = ctypes.create_string_buffer(120)
fd = libc.syscall(425, 2, ctypes.byref(params))
err = ctypes.get_errno() if fd < 0 else 0
if fd >= 0:
    os.close(fd)
soft, hard = resource.getrlimit(resource.RLIMIT_NOFILE)
with open("/proc/sys/kernel/io_uring_disabled") as f:
    disabled = f.read().strip()
with open("/proc/self/status") as f:
    seccomp = next((s.split(":", 1)[1].strip() for s in f if s.startswith("Seccomp:")), "unknown")
print(json.dumps({"arch": platform.machine(), "kernel": platform.release(), "io_uring_setup": "ok" if fd >= 0 else errno.errorcode.get(err, str(err)), "io_uring_disabled": disabled, "seccomp_mode": seccomp, "nofile_soft": soft, "nofile_hard": hard, "ready": fd >= 0, "scope": "Only checks io_uring availability, not validator readiness."}, indent=2))
sys.exit(0 if fd >= 0 else 2)
