<?php
if (!defined('WP_CLI') || !WP_CLI) exit;
$report=[];
foreach(th_pages() as $slug=>$title){
 $page=get_page_by_path($slug);
 if(!$page){$result=th_import($slug); if(is_wp_error($result)){ $report[$slug]=['error'=>$result->get_error_message()]; WP_CLI::warning($title.': '.$result->get_error_message()); continue;} $page=get_page_by_path($slug);}
 if(!$page){$report[$slug]=['error'=>'No page created'];continue;}
 wp_update_post(['ID'=>$page->ID,'post_status'=>'publish']);
 $report[$slug]=['id'=>$page->ID,'source'=>get_post_meta($page->ID,'_teenheal_source',true),'failed_media'=>get_post_meta($page->ID,'_teenheal_media_failures',true)];
 if($slug==='index'){update_option('show_on_front','page');update_option('page_on_front',$page->ID);}
 WP_CLI::log('Imported '.$title);
}
file_put_contents(__DIR__.'/migration-report.json',wp_json_encode($report,JSON_PRETTY_PRINT|JSON_UNESCAPED_SLASHES));
