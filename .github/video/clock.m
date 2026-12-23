// The simulator draws 3D without a graphics card, about a picture a second. Slowing the clock the game reads,
// then speeding the film up by as much, shows the pace a phone shows. Only for filming: never built into the app.
#import <Foundation/Foundation.h>
#import <QuartzCore/QuartzCore.h>
#import <objc/runtime.h>
#import <mach/mach_time.h>
#import <mach-o/dyld.h>
#import <mach-o/getsect.h>
#import <os/lock.h>
#import <sys/time.h>

static os_unfair_lock lock = OS_UNFAIR_LOCK_INIT;
static double factor = 1;
static uint64_t since = 0, behind = 0;

static uint64_t lagAt(uint64_t ns) {
  os_unfair_lock_lock(&lock);
  uint64_t lag = behind + (ns > since ? (uint64_t)((ns - since) * (1 - 1 / factor)) : 0);
  os_unfair_lock_unlock(&lock);
  return lag;
}
static uint64_t lag(void) { return lagAt(clock_gettime_nsec_np(CLOCK_UPTIME_RAW)); }

typedef struct { uintptr_t from, to; BOOL engine; } Range;
static Range ranges[256];
static _Atomic int count = 0;

static void added(const struct mach_header *head, intptr_t slide) {
  const char *path = NULL;
  for (uint32_t i = _dyld_image_count(); i-- > 0;) if (_dyld_get_image_header(i) == head) { path = _dyld_get_image_name(i); break; }
  if (!path || !strstr(path, ".app/") || count >= 256) return;
  unsigned long size = 0;
  uint8_t *text = getsegmentdata((const struct mach_header_64 *)head, "__TEXT", &size);
  if (!text) return;
  ranges[count] = (Range){ (uintptr_t)text, (uintptr_t)text + size, strcasestr(strrchr(path, '/'), "hermes") != NULL };
  count++;
}

// The system keeps the true time, or its own animations and touches would stall.
static int caller(void *at) {
  uintptr_t a = (uintptr_t)__builtin_extract_return_addr(at);
  for (int i = 0, n = count; i < n; i++) if (a >= ranges[i].from && a < ranges[i].to) return ranges[i].engine ? 2 : 1;
  return 0;
}
#define GAME (caller(__builtin_return_address(0)) > 0)
// Native code sleeps until a wall clock time, so only the script engine gets a late one.
#define SCRIPT (caller(__builtin_return_address(0)) == 2)

extern long long steady(void) __asm("__ZNSt3__16chrono12steady_clock3nowEv");
extern long long wall(void) __asm("__ZNSt3__16chrono12system_clock3nowEv");

static long long mySteady(void) { BOOL g = GAME; return steady() - (g ? (long long)lag() : 0); }
static long long myWall(void) { BOOL g = SCRIPT; return wall() - (g ? (long long)(lag() / 1000) : 0); }
static CFTimeInterval myMedia(void) { BOOL g = GAME; return CACurrentMediaTime() - (g ? lag() / 1e9 : 0); }
static uint64_t myTicks(void) {
  BOOL g = GAME;
  static mach_timebase_info_data_t base;
  if (!base.denom) mach_timebase_info(&base);
  return mach_absolute_time() - (g ? lag() * base.denom / base.numer : 0);
}
static uint64_t myNsec(clockid_t id) {
  BOOL g = id == CLOCK_REALTIME ? SCRIPT : GAME;
  if (id == CLOCK_THREAD_CPUTIME_ID || id == CLOCK_PROCESS_CPUTIME_ID) g = NO;
  return clock_gettime_nsec_np(id) - (g ? lag() : 0);
}
static int myClock(clockid_t id, struct timespec *t) {
  BOOL g = id == CLOCK_REALTIME ? SCRIPT : GAME;
  int r = clock_gettime(id, t);
  if (!r && g && id != CLOCK_THREAD_CPUTIME_ID && id != CLOCK_PROCESS_CPUTIME_ID) {
    uint64_t ns = t->tv_sec * 1000000000ull + t->tv_nsec - lag();
    t->tv_sec = ns / 1000000000ull; t->tv_nsec = ns % 1000000000ull;
  }
  return r;
}
static int myDay(struct timeval *t, void *zone) {
  BOOL g = SCRIPT;
  int r = gettimeofday(t, zone);
  if (!r && g && t) { uint64_t us = t->tv_sec * 1000000ull + t->tv_usec - lag() / 1000; t->tv_sec = us / 1000000; t->tv_usec = us % 1000000; }
  return r;
}

#define SWAP(mine, theirs) __attribute__((used, section("__DATA,__interpose"))) static struct { const void *a, *b; } swap_##mine = { (const void *)mine, (const void *)theirs };
SWAP(mySteady, steady)
SWAP(myWall, wall)
SWAP(myMedia, CACurrentMediaTime)
SWAP(myTicks, mach_absolute_time)
SWAP(myNsec, clock_gettime_nsec_np)
SWAP(myClock, clock_gettime)
SWAP(myDay, gettimeofday)

static void late(Class c, SEL name) {
  Method m = class_getInstanceMethod(c, name);
  if (!m) return;
  double (*was)(id, SEL) = (void *)method_getImplementation(m);
  method_setImplementation(m, imp_implementationWithBlock(^double(id me) {
    double t = was(me, name);
    return t - lagAt((uint64_t)(t * 1e9)) / 1e9;
  }));
}

static void setup(void) {
  late(CADisplayLink.class, @selector(timestamp));
  late(CADisplayLink.class, @selector(targetTimestamp));
  SEL name = NSSelectorFromString(@"createTimerForNextFrame:duration:jsSchedulingTime:repeats:");
  Method m = class_getInstanceMethod(NSClassFromString(@"RCTTiming"), name);
  NSLog(@"film clock: %d images, timers %s", count, m ? "found" : "MISSING");
  if (!m) return;
  void (*was)(id, SEL, id, double, id, BOOL) = (void *)method_getImplementation(m);
  method_setImplementation(m, imp_implementationWithBlock(^(id me, id key, double sec, id at, BOOL again) {
    was(me, name, key, sec * factor, at, again);
  }));
  // A phone gives the game sixty turns a second; unslowed turns would pile up pictures of one moment.
  SEL turn = NSSelectorFromString(@"didUpdateFrame:");
  Method t = class_getInstanceMethod(NSClassFromString(@"RCTTiming"), turn);
  if (!t) return;
  void (*tick)(id, SEL, id) = (void *)method_getImplementation(t);
  static double last = 0;
  method_setImplementation(t, imp_implementationWithBlock(^(id me, id update) {
    double now = CACurrentMediaTime();
    if (update && factor > 1 && now - last < factor / 60) return;
    last = now;
    tick(me, turn, update);
  }));
}

__attribute__((constructor)) static void start(void) {
  _dyld_register_func_for_add_image(added);
  setup();
  NSString *file = @(getenv("FILM_CLOCK") ?: "/tmp/film.clock");
  dispatch_queue_t q = dispatch_queue_create("film.clock", DISPATCH_QUEUE_SERIAL);
  static dispatch_source_t tick;
  tick = dispatch_source_create(DISPATCH_SOURCE_TYPE_TIMER, 0, 0, q);
  dispatch_source_set_timer(tick, DISPATCH_TIME_NOW, NSEC_PER_SEC / 10, 0);
  dispatch_source_set_event_handler(tick, ^{
    double want = MAX(1, [NSString stringWithContentsOfFile:file encoding:NSUTF8StringEncoding error:nil].doubleValue);
    if (want == factor) return;
    uint64_t now = clock_gettime_nsec_np(CLOCK_UPTIME_RAW), l = lagAt(now);
    os_unfair_lock_lock(&lock);
    behind = l; since = now; factor = want;
    os_unfair_lock_unlock(&lock);
    NSLog(@"film clock: %gx slower", want);
  });
  dispatch_resume(tick);
}
